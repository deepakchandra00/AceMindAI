const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { authenticateToken } = require('../middleware/auth');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Get today's cards
router.get('/today', authenticateToken, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const result = await pool.query(`
      SELECT * FROM daily_cards 
      WHERE date = $1 AND status = 'published'
      ORDER BY created_at ASC
    `, [today]);

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching daily cards:', error);
    res.status(500).json({ error: 'Failed to fetch daily cards' });
  }
});

// Get cards by date range
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { start_date, end_date, category, lang = 'en' } = req.query;
    
    let query = `
      SELECT * FROM daily_cards 
      WHERE status = 'published' AND lang = $1
    `;
    const params = [lang];
    let paramCount = 1;

    if (start_date) {
      paramCount++;
      query += ` AND date >= $${paramCount}`;
      params.push(start_date);
    }

    if (end_date) {
      paramCount++;
      query += ` AND date <= $${paramCount}`;
      params.push(end_date);
    }

    if (category) {
      paramCount++;
      query += ` AND category = $${paramCount}`;
      params.push(category);
    }

    query += ` ORDER BY date DESC, created_at ASC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching cards:', error);
    res.status(500).json({ error: 'Failed to fetch cards' });
  }
});

// Create new card (admin only)
router.post('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const {
      date,
      category,
      title,
      body,
      image_url,
      lang = 'en',
      tags = [],
      related_questions = [],
      quiz_question,
      status = 'draft'
    } = req.body;

    const result = await pool.query(`
      INSERT INTO daily_cards (
        date, category, title, body, image_url, lang, tags, 
        related_questions, quiz_question, status, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `, [
      date, category, title, body, image_url, lang, tags,
      related_questions, JSON.stringify(quiz_question), status, req.user.id
    ]);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating card:', error);
    res.status(500).json({ error: 'Failed to create card' });
  }
});

// Update card (admin only)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { id } = req.params;
    const {
      date,
      category,
      title,
      body,
      image_url,
      lang,
      tags,
      related_questions,
      quiz_question,
      status
    } = req.body;

    const result = await pool.query(`
      UPDATE daily_cards SET
        date = COALESCE($1, date),
        category = COALESCE($2, category),
        title = COALESCE($3, title),
        body = COALESCE($4, body),
        image_url = COALESCE($5, image_url),
        lang = COALESCE($6, lang),
        tags = COALESCE($7, tags),
        related_questions = COALESCE($8, related_questions),
        quiz_question = COALESCE($9, quiz_question),
        status = COALESCE($10, status)
      WHERE id = $11
      RETURNING *
    `, [
      date, category, title, body, image_url, lang, tags,
      related_questions, quiz_question ? JSON.stringify(quiz_question) : null,
      status, id
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating card:', error);
    res.status(500).json({ error: 'Failed to update card' });
  }
});

// Delete card (admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { id } = req.params;

    const result = await pool.query('DELETE FROM daily_cards WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json({ message: 'Card deleted successfully' });
  } catch (error) {
    console.error('Error deleting card:', error);
    res.status(500).json({ error: 'Failed to delete card' });
  }
});

// Bookmark card
router.post('/:id/bookmark', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if already bookmarked
    const existing = await pool.query(`
      SELECT id FROM user_bookmarks 
      WHERE user_id = $1 AND content_type = 'daily_card' AND content_id = $2
    `, [req.user.id, id]);

    if (existing.rows.length > 0) {
      // Remove bookmark
      await pool.query(`
        DELETE FROM user_bookmarks 
        WHERE user_id = $1 AND content_type = 'daily_card' AND content_id = $2
      `, [req.user.id, id]);
      
      res.json({ bookmarked: false });
    } else {
      // Add bookmark
      await pool.query(`
        INSERT INTO user_bookmarks (user_id, content_type, content_id)
        VALUES ($1, 'daily_card', $2)
      `, [req.user.id, id]);
      
      res.json({ bookmarked: true });
    }
  } catch (error) {
    console.error('Error toggling bookmark:', error);
    res.status(500).json({ error: 'Failed to toggle bookmark' });
  }
});

module.exports = router;