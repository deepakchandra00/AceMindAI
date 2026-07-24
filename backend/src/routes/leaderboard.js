const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { authenticateToken } = require('../middleware/auth');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Get leaderboard
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { scope = 'global', period = 'all_time', exam_id, institute_id } = req.query;
    
    let query = `
      SELECT 
        le.*,
        u.first_name || ' ' || u.last_name as user_name,
        u.avatar_url
      FROM leaderboard_entries le
      JOIN users u ON le.user_id = u.id
      WHERE le.scope = $1 AND le.period = $2
    `;
    
    const params = [scope, period];
    let paramCount = 2;

    if (scope === 'exam' && exam_id) {
      query += ` AND le.scope_id = $${++paramCount}`;
      params.push(exam_id);
    }

    if (scope === 'institute' && (institute_id || req.user.institute_id)) {
      query += ` AND le.scope_id = $${++paramCount}`;
      params.push(institute_id || req.user.institute_id);
    }

    query += ` ORDER BY le.rank_position ASC LIMIT 100`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

module.exports = router;