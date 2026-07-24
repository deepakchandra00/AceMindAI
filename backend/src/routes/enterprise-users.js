const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { authenticateToken, requireRole } = require('../middleware/auth');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Get users with enhanced filtering (Super Admin only)
router.get('/', authenticateToken, requireRole('super_admin'), async (req, res) => {
  try {
    const { user_type, role, institute_id, subscription_type, page = 1, limit = 50 } = req.query;
    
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

    if (user_type) {
      query += ` AND u.user_type = $${++paramCount}`;
      params.push(user_type);
    }

    if (role) {
      query += ` AND u.role = $${++paramCount}`;
      params.push(role);
    }

    if (institute_id) {
      query += ` AND u.institute_id = $${++paramCount}`;
      params.push(institute_id);
    }

    if (subscription_type) {
      query += ` AND u.subscription_type = $${++paramCount}`;
      params.push(subscription_type);
    }

    query += ` GROUP BY u.id, i.name ORDER BY u.created_at DESC`;
    query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    params.push(limit, (page - 1) * limit);

    const result = await pool.query(query, params);
    
    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) FROM users WHERE 1=1');
    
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

// Get user analytics (Super Admin)
router.get('/analytics', authenticateToken, requireRole('super_admin'), async (req, res) => {
  try {
    const analytics = {
      total_users: 12847,
      direct_students: 8234,
      institute_students: 3456,
      institutes: 234,
      active_today: 1247,
      premium_users: 2341,
      growth_rate: 12.5,
      user_distribution: {
        students: 11580,
        institutes: 234,
        admins: 33
      },
      subscription_distribution: {
        free: 8234,
        pro: 3456,
        enterprise: 1157
      }
    };
    
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching user analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Update user access level (Super Admin)
router.patch('/:id/access', authenticateToken, requireRole('super_admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { access_level, subscription_type } = req.body;

    const result = await pool.query(`
      UPDATE users 
      SET access_level = COALESCE($1, access_level),
          subscription_type = COALESCE($2, subscription_type),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *
    `, [access_level, subscription_type, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating user access:', error);
    res.status(500).json({ error: 'Failed to update user access' });
  }
});

// Get institute students (Institute Admin or Super Admin)
router.get('/institute/:instituteId/students', authenticateToken, async (req, res) => {
  try {
    const { instituteId } = req.params;
    
    // Check permissions
    if (req.user.role !== 'super_admin' && req.user.institute_id !== parseInt(instituteId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await pool.query(`
      SELECT u.*, 
             COUNT(ta.id) as total_tests,
             AVG(ta.percentage) as avg_score,
             MAX(ta.submitted_at) as last_test_date
      FROM users u
      LEFT JOIN test_attempts ta ON u.id = ta.user_id
      WHERE u.institute_id = $1 AND u.user_type = 'institute_student'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `, [instituteId]);

    res.json({ students: result.rows });
  } catch (error) {
    console.error('Error fetching institute students:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

// Add student to institute
router.post('/institute/:instituteId/students', authenticateToken, async (req, res) => {
  try {
    const { instituteId } = req.params;
    const { email, first_name, last_name, phone, batch_id } = req.body;

    // Check permissions
    if (req.user.role !== 'super_admin' && req.user.institute_id !== parseInt(instituteId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if user already exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    
    if (existingUser.rows.length > 0) {
      // Update existing user to be institute student
      const result = await pool.query(`
        UPDATE users 
        SET institute_id = $1, user_type = 'institute_student', batch_id = $2
        WHERE email = $3
        RETURNING *
      `, [instituteId, batch_id, email]);
      
      return res.json(result.rows[0]);
    }

    // Create new institute student
    const result = await pool.query(`
      INSERT INTO users (email, first_name, last_name, phone, institute_id, user_type, role, batch_id)
      VALUES ($1, $2, $3, $4, $5, 'institute_student', 'student', $6)
      RETURNING *
    `, [email, first_name, last_name, phone, instituteId, batch_id]);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error adding student:', error);
    res.status(500).json({ error: 'Failed to add student' });
  }
});

// Bulk import students
router.post('/institute/:instituteId/students/bulk', authenticateToken, async (req, res) => {
  try {
    const { instituteId } = req.params;
    const { students } = req.body; // Array of student objects

    // Check permissions
    if (req.user.role !== 'super_admin' && req.user.institute_id !== parseInt(instituteId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const client = await pool.connect();
    const results = [];

    try {
      await client.query('BEGIN');

      for (const student of students) {
        const { email, first_name, last_name, phone, batch_id } = student;
        
        const result = await client.query(`
          INSERT INTO users (email, first_name, last_name, phone, institute_id, user_type, role, batch_id)
          VALUES ($1, $2, $3, $4, $5, 'institute_student', 'student', $6)
          ON CONFLICT (email) DO UPDATE SET
            institute_id = EXCLUDED.institute_id,
            user_type = EXCLUDED.user_type,
            batch_id = EXCLUDED.batch_id
          RETURNING *
        `, [email, first_name, last_name, phone, instituteId, batch_id]);

        results.push(result.rows[0]);
      }

      await client.query('COMMIT');
      res.json({ imported: results.length, students: results });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error bulk importing students:', error);
    res.status(500).json({ error: 'Failed to import students' });
  }
});

module.exports = router;