const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { authenticateToken } = require('../middleware/auth');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Get all groups (with filters)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { scope, search, my_groups } = req.query;
    
    let query = `
      SELECT 
        sg.*,
        COUNT(gm.id) as member_count,
        CASE WHEN ugm.user_id IS NOT NULL THEN true ELSE false END as is_member,
        u.first_name || ' ' || u.last_name as created_by_name
      FROM study_groups sg
      LEFT JOIN group_members gm ON sg.id = gm.group_id
      LEFT JOIN group_members ugm ON sg.id = ugm.group_id AND ugm.user_id = $1
      LEFT JOIN users u ON sg.created_by = u.id
    `;
    
    const params = [req.user.id];
    let paramCount = 1;
    const conditions = [];

    if (scope) {
      paramCount++;
      conditions.push(`sg.scope = $${paramCount}`);
      params.push(scope);
    }

    if (search) {
      paramCount++;
      conditions.push(`(sg.name ILIKE $${paramCount} OR sg.description ILIKE $${paramCount})`);
      params.push(`%${search}%`);
    }

    if (my_groups === 'true') {
      conditions.push(`ugm.user_id IS NOT NULL`);
    }

    // Add institute filter for institute-scoped groups
    if (req.user.institute_id) {
      conditions.push(`(sg.scope != 'institute' OR sg.institute_id = ${req.user.institute_id})`);
    } else {
      conditions.push(`sg.scope != 'institute'`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ` GROUP BY sg.id, ugm.user_id, u.first_name, u.last_name ORDER BY sg.created_at DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching groups:', error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// Get single group details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const groupResult = await pool.query(`
      SELECT 
        sg.*,
        COUNT(gm.id) as member_count,
        CASE WHEN ugm.user_id IS NOT NULL THEN true ELSE false END as is_member,
        u.first_name || ' ' || u.last_name as created_by_name
      FROM study_groups sg
      LEFT JOIN group_members gm ON sg.id = gm.group_id
      LEFT JOIN group_members ugm ON sg.id = ugm.group_id AND ugm.user_id = $1
      LEFT JOIN users u ON sg.created_by = u.id
      WHERE sg.id = $2
      GROUP BY sg.id, ugm.user_id, u.first_name, u.last_name
    `, [req.user.id, id]);

    if (groupResult.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const group = groupResult.rows[0];

    // Check if user has access to this group
    if (group.scope === 'private' && !group.is_member) {
      return res.status(403).json({ error: 'Access denied to private group' });
    }

    // Get recent messages if user is a member
    let messages = [];
    if (group.is_member) {
      const messagesResult = await pool.query(`
        SELECT 
          gm.*,
          u.first_name || ' ' || u.last_name as user_name,
          u.avatar_url
        FROM group_messages gm
        JOIN users u ON gm.user_id = u.id
        WHERE gm.group_id = $1
        ORDER BY gm.created_at DESC
        LIMIT 50
      `, [id]);
      
      messages = messagesResult.rows.reverse();
    }

    res.json({ ...group, messages });
  } catch (error) {
    console.error('Error fetching group:', error);
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

// Create new group
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      name,
      description,
      scope = 'public',
      tags = [],
      capacity = 50
    } = req.body;

    const institute_id = scope === 'institute' ? req.user.institute_id : null;

    const result = await pool.query(`
      INSERT INTO study_groups (
        name, description, scope, institute_id, capacity, tags, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [name, description, scope, institute_id, capacity, tags, req.user.id]);

    const group = result.rows[0];

    // Add creator as admin member
    await pool.query(`
      INSERT INTO group_members (group_id, user_id, role)
      VALUES ($1, $2, 'admin')
    `, [group.id, req.user.id]);

    res.status(201).json(group);
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// Join group
router.post('/:id/join', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if group exists and user can join
    const groupResult = await pool.query(`
      SELECT sg.*, COUNT(gm.id) as current_members
      FROM study_groups sg
      LEFT JOIN group_members gm ON sg.id = gm.group_id
      WHERE sg.id = $1
      GROUP BY sg.id
    `, [id]);

    if (groupResult.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const group = groupResult.rows[0];

    // Check capacity
    if (group.current_members >= group.capacity) {
      return res.status(400).json({ error: 'Group is at full capacity' });
    }

    // Check if already a member
    const existingMember = await pool.query(`
      SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2
    `, [id, req.user.id]);

    if (existingMember.rows.length > 0) {
      return res.status(400).json({ error: 'Already a member of this group' });
    }

    // Add member
    await pool.query(`
      INSERT INTO group_members (group_id, user_id, role)
      VALUES ($1, $2, 'member')
    `, [id, req.user.id]);

    res.json({ message: 'Successfully joined group' });
  } catch (error) {
    console.error('Error joining group:', error);
    res.status(500).json({ error: 'Failed to join group' });
  }
});

// Leave group
router.post('/:id/leave', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      DELETE FROM group_members 
      WHERE group_id = $1 AND user_id = $2
      RETURNING *
    `, [id, req.user.id]);

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Not a member of this group' });
    }

    res.json({ message: 'Successfully left group' });
  } catch (error) {
    console.error('Error leaving group:', error);
    res.status(500).json({ error: 'Failed to leave group' });
  }
});

// Send message to group
router.post('/:id/messages', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { message_text, message_type = 'text', attachments = [] } = req.body;

    // Check if user is a member
    const memberCheck = await pool.query(`
      SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2
    `, [id, req.user.id]);

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Must be a group member to send messages' });
    }

    const result = await pool.query(`
      INSERT INTO group_messages (group_id, user_id, message_text, message_type, attachments)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [id, req.user.id, message_text, message_type, attachments]);

    // Get user info for the response
    const messageWithUser = await pool.query(`
      SELECT 
        gm.*,
        u.first_name || ' ' || u.last_name as user_name,
        u.avatar_url
      FROM group_messages gm
      JOIN users u ON gm.user_id = u.id
      WHERE gm.id = $1
    `, [result.rows[0].id]);

    res.status(201).json(messageWithUser.rows[0]);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Get group messages
router.get('/:id/messages', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Check if user is a member
    const memberCheck = await pool.query(`
      SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2
    `, [id, req.user.id]);

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Must be a group member to view messages' });
    }

    const result = await pool.query(`
      SELECT 
        gm.*,
        u.first_name || ' ' || u.last_name as user_name,
        u.avatar_url
      FROM group_messages gm
      JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = $1
      ORDER BY gm.created_at DESC
      LIMIT $2 OFFSET $3
    `, [id, limit, offset]);

    res.json(result.rows.reverse());
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Get group members
router.get('/:id/members', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user has access to view members
    const accessCheck = await pool.query(`
      SELECT sg.scope, gm.user_id as is_member
      FROM study_groups sg
      LEFT JOIN group_members gm ON sg.id = gm.group_id AND gm.user_id = $1
      WHERE sg.id = $2
    `, [req.user.id, id]);

    if (accessCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { scope, is_member } = accessCheck.rows[0];
    if (scope === 'private' && !is_member) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await pool.query(`
      SELECT 
        gm.role,
        gm.joined_at,
        u.id,
        u.first_name || ' ' || u.last_name as name,
        u.avatar_url
      FROM group_members gm
      JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = $1
      ORDER BY 
        CASE gm.role 
          WHEN 'admin' THEN 1 
          WHEN 'moderator' THEN 2 
          ELSE 3 
        END,
        gm.joined_at ASC
    `, [id]);

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
});

module.exports = router;