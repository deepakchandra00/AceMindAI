const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const socketService = require('../services/socketService');

const router = express.Router();

// Create group test (Institute only)
router.post('/', authenticateToken, requireRole(['INSTRUCTOR']), asyncHandler(async (req, res) => {
  const {
    title,
    description,
    examCategoryId,
    durationMinutes,
    scheduledAt,
    questionIds,
    settings
  } = req.body;

  if (!title || !examCategoryId || !questionIds || questionIds.length === 0) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // Create group test
    const testResult = await client.query(
      `INSERT INTO tests (
        title, description, test_type, exam_category_id, duration_minutes,
        total_questions, is_scheduled, scheduled_at, institute_id, created_by, settings
      ) VALUES ($1, $2, 'group', $3, $4, $5, true, $6, $7, $8, $9)
      RETURNING id`,
      [
        title, description, examCategoryId, durationMinutes,
        questionIds.length, scheduledAt, req.user.institute_id, req.user.id,
        JSON.stringify({ ...settings, isGroupTest: true })
      ]
    );

    const testId = testResult.rows[0].id;

    // Add questions to test
    for (let i = 0; i < questionIds.length; i++) {
      await client.query(
        'INSERT INTO test_questions (test_id, question_id, question_order, marks) VALUES ($1, $2, $3, $4)',
        [testId, questionIds[i].id, i + 1, questionIds[i].marks || 1]
      );
    }

    await client.query('COMMIT');

    // Notify all students in the institute
    const students = await db.query(
      'SELECT id FROM users WHERE institute_id = $1 AND role = $2',
      [req.user.institute_id, 'student']
    );

    students.rows.forEach(student => {
      socketService.socketService.notifyUser(student.id, `New group test: ${title}`, 'info');
    });

    res.status(201).json({
      message: 'Group test created successfully',
      testId
    });

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));

// Join group test
router.post('/:id/join', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if test exists and is accessible
  const testResult = await db.query(
    `SELECT t.*, 
            (CASE WHEN t.institute_id = $2 THEN true ELSE false END) as accessible
     FROM tests t
     WHERE t.id = $1 AND t.test_type = 'group' AND t.is_active = true`,
    [id, req.user.institute_id]
  );

  if (testResult.rows.length === 0 || !testResult.rows[0].accessible) {
    return res.status(404).json({ error: 'Group test not found or not accessible' });
  }

  const test = testResult.rows[0];

  // Check if test is scheduled and time is valid
  if (test.scheduled_at && new Date(test.scheduled_at) > new Date()) {
    return res.status(400).json({ error: 'Test is not yet available' });
  }

  // Check if user has already joined
  const existingAttempt = await db.query(
    'SELECT id FROM test_attempts WHERE test_id = $1 AND user_id = $2',
    [id, req.user.id]
  );

  if (existingAttempt.rows.length > 0) {
    return res.status(400).json({ error: 'Already joined this test' });
  }

  // Create test attempt
  const attemptResult = await db.query(
    `INSERT INTO test_attempts (test_id, user_id, total_questions)
     VALUES ($1, $2, $3)
     RETURNING id, started_at`,
    [id, req.user.id, test.total_questions]
  );

  // Note: Socket room joining handled by frontend

  res.json({
    message: 'Joined group test successfully',
    attempt: attemptResult.rows[0]
  });
}));

// Get group test leaderboard
router.get('/:id/leaderboard', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT ta.user_id, ta.percentage, ta.score, ta.submitted_at,
            u.first_name || ' ' || u.last_name as user_name,
            ROW_NUMBER() OVER (ORDER BY ta.percentage DESC, ta.submitted_at ASC) as rank
     FROM test_attempts ta
     JOIN users u ON ta.user_id = u.id
     WHERE ta.test_id = $1 AND ta.is_completed = true
     ORDER BY ta.percentage DESC, ta.submitted_at ASC`,
    [id]
  );

  res.json({
    leaderboard: result.rows
  });
}));

module.exports = router;