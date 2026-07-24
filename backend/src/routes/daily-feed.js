const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const aiService = require('../services/aiService');

const router = express.Router();

// Get daily feed (public + authenticated)
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, subject, contentType } = req.query;
  const offset = (page - 1) * limit;
  const userId = req.user?.id;

  let whereConditions = ['dc.publish_date >= CURRENT_DATE - INTERVAL \'7 days\''];
  let queryParams = [];
  let paramIndex = 1;

  // Filter by subject if provided
  if (subject) {
    whereConditions.push(`dc.category ILIKE $${paramIndex}`);
    queryParams.push(`%${subject}%`);
    paramIndex++;
  }

  // Filter by content type
  if (contentType) {
    whereConditions.push(`dc.content_type = $${paramIndex}`);
    queryParams.push(contentType);
    paramIndex++;
  }

  const whereClause = whereConditions.join(' AND ');

  // Get personalized content if user is logged in
  let personalizedQuery = '';
  if (userId) {
    personalizedQuery = `
      LEFT JOIN user_content_preferences ucp ON ucp.user_id = ${userId}
      LEFT JOIN user_bookmarks ub ON ub.content_id = dc.id AND ub.user_id = ${userId}
    `;
  }

  const result = await db.query(`
    SELECT 
      dc.id, dc.title, dc.content, dc.content_type, dc.category, 
      dc.tags, dc.image_url, dc.is_featured, dc.publish_date,
      ${userId ? 'ub.id IS NOT NULL as is_bookmarked,' : 'false as is_bookmarked,'}
      (SELECT COUNT(*) FROM content_quiz_questions WHERE content_id = dc.id) as quiz_count
    FROM daily_content dc
    ${personalizedQuery}
    WHERE ${whereClause}
    ORDER BY dc.is_featured DESC, dc.publish_date DESC
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `, [...queryParams, limit, offset]);

  const countResult = await db.query(`
    SELECT COUNT(*) as total FROM daily_content dc WHERE ${whereClause}
  `, queryParams);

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

// Get content by ID with engagement tracking
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.id;

  const result = await db.query(`
    SELECT 
      dc.*,
      ${userId ? '(SELECT id FROM user_bookmarks WHERE user_id = $2 AND content_id = dc.id) IS NOT NULL as is_bookmarked' : 'false as is_bookmarked'}
    FROM daily_content dc 
    WHERE dc.id = $1
  `, userId ? [id, userId] : [id]);

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Content not found' });
  }

  // Track view engagement if user is logged in
  if (userId) {
    await db.query(`
      INSERT INTO content_engagement (user_id, content_id, action_type)
      VALUES ($1, $2, 'view')
      ON CONFLICT DO NOTHING
    `, [userId, id]);
  }

  // Get quiz questions for this content
  const quizResult = await db.query(`
    SELECT id, question_text, options, correct_answer, explanation
    FROM content_quiz_questions 
    WHERE content_id = $1
  `, [id]);

  res.json({
    content: result.rows[0],
    quiz_questions: quizResult.rows
  });
}));

// Bookmark/unbookmark content
router.post('/:id/bookmark', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const existing = await db.query(
    'SELECT id FROM user_bookmarks WHERE user_id = $1 AND content_id = $2',
    [userId, id]
  );

  if (existing.rows.length > 0) {
    // Remove bookmark
    await db.query(
      'DELETE FROM user_bookmarks WHERE user_id = $1 AND content_id = $2',
      [userId, id]
    );
    res.json({ bookmarked: false });
  } else {
    // Add bookmark
    await db.query(
      'INSERT INTO user_bookmarks (user_id, content_id) VALUES ($1, $2)',
      [userId, id]
    );
    res.json({ bookmarked: true });
  }
}));

// Share content (track engagement)
router.post('/:id/share', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.id;

  if (userId) {
    await db.query(`
      INSERT INTO content_engagement (user_id, content_id, action_type)
      VALUES ($1, $2, 'share')
    `, [userId, id]);
  }

  res.json({ message: 'Share tracked successfully' });
}));

// Start quiz for content
router.post('/:id/quiz/start', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // Track quiz start
  await db.query(`
    INSERT INTO content_engagement (user_id, content_id, action_type)
    VALUES ($1, $2, 'quiz_start')
  `, [userId, id]);

  // Get quiz questions
  const questions = await db.query(`
    SELECT id, question_text, options
    FROM content_quiz_questions 
    WHERE content_id = $1
    ORDER BY RANDOM()
  `, [id]);

  res.json({ questions: questions.rows });
}));

// Submit quiz answers
router.post('/:id/quiz/submit', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { answers } = req.body;
  const userId = req.user.id;

  // Get correct answers
  const questions = await db.query(`
    SELECT id, correct_answer, explanation
    FROM content_quiz_questions 
    WHERE content_id = $1
  `, [id]);

  let correctCount = 0;
  const results = [];

  questions.rows.forEach(question => {
    const userAnswer = answers.find(a => a.questionId === question.id);
    const isCorrect = userAnswer && userAnswer.answer === question.correct_answer;
    
    if (isCorrect) correctCount++;
    
    results.push({
      questionId: question.id,
      correct: isCorrect,
      correctAnswer: question.correct_answer,
      explanation: question.explanation
    });
  });

  const score = Math.round((correctCount / questions.rows.length) * 100);

  // Track quiz completion
  await db.query(`
    INSERT INTO content_engagement (user_id, content_id, action_type, quiz_score)
    VALUES ($1, $2, 'quiz_complete', $3)
  `, [userId, id, score]);

  // Update user progress and gamification
  await updateUserGamification(userId, score, 'daily_quiz');

  res.json({
    score,
    correctCount,
    totalQuestions: questions.rows.length,
    results
  });
}));

// Get user's bookmarked content
router.get('/user/bookmarks', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const result = await db.query(`
    SELECT 
      dc.id, dc.title, dc.content, dc.content_type, dc.category,
      dc.image_url, dc.publish_date, ub.created_at as bookmarked_at
    FROM user_bookmarks ub
    JOIN daily_content dc ON ub.content_id = dc.id
    WHERE ub.user_id = $1
    ORDER BY ub.created_at DESC
    LIMIT $2 OFFSET $3
  `, [userId, limit, offset]);

  res.json({ bookmarks: result.rows });
}));

// Get personalized feed based on user preferences
router.get('/personalized/feed', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit = 10 } = req.query;

  // Get user preferences
  const preferences = await db.query(`
    SELECT preferred_subjects, content_types, difficulty_preference
    FROM user_content_preferences 
    WHERE user_id = $1
  `, [userId]);

  let subjectFilter = '';
  if (preferences.rows.length > 0 && preferences.rows[0].preferred_subjects.length > 0) {
    const subjects = preferences.rows[0].preferred_subjects.map(s => `'${s}'`).join(',');
    subjectFilter = `AND dc.category IN (${subjects})`;
  }

  const result = await db.query(`
    SELECT 
      dc.id, dc.title, dc.content, dc.content_type, dc.category,
      dc.image_url, dc.is_featured, dc.publish_date,
      (SELECT COUNT(*) FROM content_quiz_questions WHERE content_id = dc.id) as quiz_count
    FROM daily_content dc
    WHERE dc.publish_date >= CURRENT_DATE - INTERVAL '7 days'
    ${subjectFilter}
    ORDER BY dc.is_featured DESC, dc.publish_date DESC
    LIMIT $1
  `, [limit]);

  res.json({ content: result.rows });
}));

// Helper function for gamification
async function updateUserGamification(userId, score, category) {
  // Update leaderboard
  const today = new Date().toISOString().split('T')[0];
  
  await db.query(`
    INSERT INTO leaderboards (user_id, category, score, period_start, period_end)
    VALUES ($1, $2, $3, $4, $4)
    ON CONFLICT (user_id, category, period_start) 
    DO UPDATE SET score = leaderboards.score + $3, updated_at = CURRENT_TIMESTAMP
  `, [userId, category, score, today]);

  // Award badges based on performance
  if (score >= 90) {
    await db.query(`
      INSERT INTO user_badges (user_id, badge_type, badge_name, description)
      VALUES ($1, 'quiz_master', 'Quiz Master', 'Scored 90%+ on daily quiz')
      ON CONFLICT DO NOTHING
    `, [userId]);
  }
}

module.exports = router;