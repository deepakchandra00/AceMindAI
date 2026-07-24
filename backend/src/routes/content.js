const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const aiService = require('../services/aiService');

const router = express.Router();

// Get daily content
router.get('/daily', authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, contentType, category, date } = req.query;
  const offset = (page - 1) * limit;

  let whereConditions = [];
  let queryParams = [];
  let paramIndex = 1;

  if (contentType) {
    whereConditions.push(`content_type = $${paramIndex}`);
    queryParams.push(contentType);
    paramIndex++;
  }

  if (category) {
    whereConditions.push(`category ILIKE $${paramIndex}`);
    queryParams.push(`%${category}%`);
    paramIndex++;
  }

  if (date) {
    whereConditions.push(`publish_date = $${paramIndex}`);
    queryParams.push(date);
    paramIndex++;
  } else {
    // Default to recent content
    whereConditions.push(`publish_date >= CURRENT_DATE - INTERVAL '7 days'`);
  }

  const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

  const result = await db.query(
    `SELECT id, title, content, content_type, category, tags, source_url,
            image_url, is_featured, publish_date, created_at
     FROM daily_content
     ${whereClause}
     ORDER BY is_featured DESC, publish_date DESC, created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...queryParams, limit, offset]
  );

  const countResult = await db.query(
    `SELECT COUNT(*) as total FROM daily_content ${whereClause}`,
    queryParams
  );

  res.json({
    content: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].total),
      pages: Math.ceil(countResult.rows[0].total / limit)
    }
  });
}));

// Get content by ID
router.get('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    'SELECT * FROM daily_content WHERE id = $1',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Content not found' });
  }

  res.json({ content: result.rows[0] });
}));

// Create daily content (admin only)
router.post('/daily', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const {
    title,
    content,
    contentType,
    category,
    tags,
    sourceUrl,
    imageUrl,
    isFeatured,
    publishDate
  } = req.body;

  if (!title || !content || !contentType) {
    return res.status(400).json({ error: 'Title, content, and content type are required' });
  }

  // Generate embedding for content
  const embedding = await aiService.generateEmbedding(content);

  const result = await db.query(
    `INSERT INTO daily_content (
      title, content, content_type, category, tags, source_url,
      image_url, is_featured, publish_date, embedding
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id, title, content_type, publish_date`,
    [
      title, content, contentType, category, tags, sourceUrl,
      imageUrl, isFeatured, publishDate || new Date().toISOString().split('T')[0],
      JSON.stringify(embedding)
    ]
  );

  res.status(201).json({
    message: 'Content created successfully',
    content: result.rows[0]
  });
}));

// Generate AI content
router.post('/generate', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { type, topic, category } = req.body;

  if (!type || !topic) {
    return res.status(400).json({ error: 'Type and topic are required' });
  }

  try {
    const generatedContent = await aiService.generateDailyContent(type, topic);
    
    // Generate title based on type and topic
    let title;
    switch (type) {
      case 'news':
        title = `Current Affairs: ${topic}`;
        break;
      case 'concept':
        title = `Quick Concept: ${topic}`;
        break;
      case 'tip':
        title = `Study Tip: ${topic}`;
        break;
      default:
        title = `Daily Update: ${topic}`;
    }

    // Generate embedding
    const embedding = await aiService.generateEmbedding(generatedContent);

    // Save to database
    const result = await db.query(
      `INSERT INTO daily_content (
        title, content, content_type, category, publish_date, embedding
      ) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5)
      RETURNING id, title, content, content_type, publish_date`,
      [title, generatedContent, type, category, JSON.stringify(embedding)]
    );

    res.json({
      message: 'AI content generated successfully',
      content: result.rows[0]
    });

  } catch (error) {
    console.error('Error generating AI content:', error);
    res.status(500).json({ error: 'Failed to generate content' });
  }
}));

// Search content
router.post('/search', authenticateToken, asyncHandler(async (req, res) => {
  const { query, limit = 10, threshold = 0.7 } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Search query is required' });
  }

  try {
    // Generate embedding for search query
    const queryEmbedding = await aiService.generateEmbedding(query);

    // Perform vector similarity search
    const result = await db.query(
      `SELECT id, title, content, content_type, category, publish_date,
              (1 - (embedding <=> $1::vector)) as similarity
       FROM daily_content
       WHERE (1 - (embedding <=> $1::vector)) > $2
       ORDER BY embedding <=> $1::vector
       LIMIT $3`,
      [JSON.stringify(queryEmbedding), threshold, limit]
    );

    res.json({
      query,
      results: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Error in content search:', error);
    res.status(500).json({ error: 'Search failed' });
  }
}));

// Get trending topics
router.get('/trending/topics', authenticateToken, asyncHandler(async (req, res) => {
  const result = await db.query(
    `SELECT category, COUNT(*) as count
     FROM daily_content
     WHERE publish_date >= CURRENT_DATE - INTERVAL '30 days'
     GROUP BY category
     ORDER BY count DESC
     LIMIT 10`
  );

  res.json({ trending_topics: result.rows });
}));

// Get content analytics (admin only)
router.get('/analytics/overview', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { period = '30' } = req.query;

  // Content stats
  const contentStats = await db.query(
    `SELECT 
       content_type,
       COUNT(*) as total,
       COUNT(CASE WHEN publish_date >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as this_week,
       COUNT(CASE WHEN is_featured THEN 1 END) as featured
     FROM daily_content
     WHERE created_at >= CURRENT_DATE - INTERVAL '${period} days'
     GROUP BY content_type
     ORDER BY total DESC`
  );

  // Category distribution
  const categoryStats = await db.query(
    `SELECT category, COUNT(*) as count
     FROM daily_content
     WHERE created_at >= CURRENT_DATE - INTERVAL '${period} days'
     GROUP BY category
     ORDER BY count DESC
     LIMIT 10`
  );

  // Daily content creation trend
  const dailyTrend = await db.query(
    `SELECT 
       DATE(created_at) as date,
       COUNT(*) as content_count
     FROM daily_content
     WHERE created_at >= CURRENT_DATE - INTERVAL '${period} days'
     GROUP BY DATE(created_at)
     ORDER BY date DESC`
  );

  res.json({
    content_by_type: contentStats.rows,
    category_distribution: categoryStats.rows,
    daily_trend: dailyTrend.rows
  });
}));

// Update content
router.put('/:id', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    title,
    content,
    contentType,
    category,
    tags,
    sourceUrl,
    imageUrl,
    isFeatured
  } = req.body;

  // Generate new embedding if content changed
  let embedding = null;
  if (content) {
    embedding = await aiService.generateEmbedding(content);
  }

  const result = await db.query(
    `UPDATE daily_content SET
      title = COALESCE($1, title),
      content = COALESCE($2, content),
      content_type = COALESCE($3, content_type),
      category = COALESCE($4, category),
      tags = COALESCE($5, tags),
      source_url = COALESCE($6, source_url),
      image_url = COALESCE($7, image_url),
      is_featured = COALESCE($8, is_featured),
      embedding = COALESCE($9, embedding)
     WHERE id = $10
     RETURNING id, title, content_type, category`,
    [
      title, content, contentType, category, tags, sourceUrl,
      imageUrl, isFeatured, embedding ? JSON.stringify(embedding) : null, id
    ]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Content not found' });
  }

  res.json({
    message: 'Content updated successfully',
    content: result.rows[0]
  });
}));

// Delete content
router.delete('/:id', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    'DELETE FROM daily_content WHERE id = $1 RETURNING id',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Content not found' });
  }

  res.json({ message: 'Content deleted successfully' });
}));

module.exports = router;