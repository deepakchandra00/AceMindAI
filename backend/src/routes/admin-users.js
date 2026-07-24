const express = require('express');
const { Pool } = require('pg');
const { authenticateToken, requireRole } = require('../middleware/auth');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const router = express.Router();

// Get all users (Admin only)
router.get('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const { role, user_type, search, page = 1, limit = 50 } = req.query;
    
    let query = `
      SELECT u.*, i.name as institute_name,
             COUNT(ta.id) as total_attempts,
             AVG(ta.percentage) as avg_score
      FROM users u
      LEFT JOIN institutes i ON u.institute_id = i.id
      LEFT JOIN test_attempts ta ON u.id = ta.user_id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;

    if (role) {
      query += ` AND u.role = $${++paramCount}`;
      params.push(role);
    }

    if (user_type) {
      query += ` AND u.user_type = $${++paramCount}`;
      params.push(user_type);
    }

    if (search) {
      query += ` AND (u.first_name ILIKE $${++paramCount} OR u.last_name ILIKE $${++paramCount} OR u.email ILIKE $${++paramCount})`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      paramCount += 2;
    }

    query += ` GROUP BY u.id, i.name ORDER BY u.created_at DESC`;
    query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    params.push(limit, (page - 1) * limit);

    const result = await pool.query(query, params);
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
    const countParams = [];
    let countParamCount = 0;

    if (role) {
      countQuery += ` AND role = $${++countParamCount}`;
      countParams.push(role);
    }

    if (user_type) {
      countQuery += ` AND user_type = $${++countParamCount}`;
      countParams.push(user_type);
    }

    if (search) {
      countQuery += ` AND (first_name ILIKE $${++countParamCount} OR last_name ILIKE $${++countParamCount} OR email ILIKE $${++countParamCount})`;
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
      countParamCount += 2;
    }

    const countResult = await pool.query(countQuery, countParams);
    
    res.json({
      users: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Update user status
router.patch('/:id/status', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    const result = await pool.query(`
      UPDATE users 
      SET is_active = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `, [is_active, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// Get user analytics
router.get('/analytics', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), async (req, res) => {
  try {
    const analytics = await pool.query(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN user_type = 'direct' THEN 1 END) as direct_students,
        COUNT(CASE WHEN user_type = 'institute_student' THEN 1 END) as institute_students,
        COUNT(CASE WHEN role = 'institute' THEN 1 END) as institutes,
        COUNT(CASE WHEN is_active = true AND last_activity_date >= CURRENT_DATE THEN 1 END) as active_today,
        COUNT(CASE WHEN subscription_type = 'pro' OR subscription_type = 'enterprise' THEN 1 END) as premium_users
      FROM users
    `);

    const userDistribution = await pool.query(`
      SELECT role, COUNT(*) as count
      FROM users
      GROUP BY role
    `);

    const subscriptionDistribution = await pool.query(`
      SELECT subscription_type, COUNT(*) as count
      FROM users
      GROUP BY subscription_type
    `);

    res.json({
      overview: analytics.rows[0],
      user_distribution: userDistribution.rows.reduce((acc, row) => {
        acc[row.role] = parseInt(row.count);
        return acc;
      }, {}),
      subscription_distribution: subscriptionDistribution.rows.reduce((acc, row) => {
        acc[row.subscription_type] = parseInt(row.count);
        return acc;
      }, {})
    });
  } catch (error) {
    console.error('Error fetching user analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;