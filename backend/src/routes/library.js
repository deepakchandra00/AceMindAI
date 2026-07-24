const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { authenticateToken } = require('../middleware/auth');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Get documents
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { type, subject, search } = req.query;
    
    let query = `
      SELECT d.*, e.name as exam_name, s.name as subject_name
      FROM documents d
      LEFT JOIN exams e ON d.exam_id = e.id
      LEFT JOIN subjects s ON d.subject_id = s.id
      WHERE d.visibility = 'public'
    `;
    
    const params = [];
    let paramCount = 0;

    if (req.user.institute_id) {
      query += ` OR (d.visibility = 'institute' AND d.institute_id = $${++paramCount})`;
      params.push(req.user.institute_id);
    }

    if (type) {
      query += ` AND d.file_type = $${++paramCount}`;
      params.push(type);
    }

    if (subject) {
      query += ` AND s.slug = $${++paramCount}`;
      params.push(subject);
    }

    if (search) {
      query += ` AND (d.title ILIKE $${++paramCount} OR d.parsed_text ILIKE $${++paramCount})`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY d.created_at DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

module.exports = router;