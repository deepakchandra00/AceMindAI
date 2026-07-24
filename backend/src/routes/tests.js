const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');

const router = express.Router();

// Get tests with filters
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, testType, examCategoryId, instituteId } = req.query;
  const offset = (page - 1) * limit;

  let whereConditions = ['t.is_active = true'];
  let queryParams = [];
  let paramIndex = 1;

  if (testType) {
    whereConditions.push(`t.test_type = $${paramIndex}`);
    queryParams.push(testType);
    paramIndex++;
  }

  // Skip exam_category_id filter since column doesn't exist
  // if (examCategoryId) {
  //   whereConditions.push(`t.exam_category_id = $${paramIndex}`);
  //   queryParams.push(examCategoryId);
  //   paramIndex++;
  // }

  // Role-based access control
  if (req.user.role === 'student') {
    whereConditions.push(`(t.institute_id IS NULL OR t.institute_id = $${paramIndex})`);
    queryParams.push(req.user.institute_id);
    paramIndex++;
  } else if (req.user.role === 'institute') {
    whereConditions.push(`(t.institute_id IS NULL OR t.institute_id = $${paramIndex})`);
    queryParams.push(req.user.institute_id);
    paramIndex++;
  } else if (instituteId && req.user.role === 'admin') {
    whereConditions.push(`t.institute_id = $${paramIndex}`);
    queryParams.push(instituteId);
    paramIndex++;
  }

  const whereClause = whereConditions.join(' AND ');

  const result = await db.query(
    `SELECT t.id, t.title, t.description, t.test_type, t.created_at,
            i.name as institute_name,
            (SELECT COUNT(*) FROM test_attempts WHERE test_id = t.id) as attempt_count
     FROM tests t
     LEFT JOIN institutes i ON t.institute_id = i.id
     WHERE ${whereClause}
     ORDER BY t.created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...queryParams, limit, offset]
  );

  const countResult = await db.query(
    `SELECT COUNT(*) as total FROM tests t WHERE ${whereClause}`,
    queryParams
  );

  res.json({
    tests: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].total),
      pages: Math.ceil(countResult.rows[0].total / limit)
    }
  });
}));

// Get test details
router.get('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT t.*, ec.name as exam_category_name, i.name as institute_name,
            u.first_name || ' ' || u.last_name as created_by_name
     FROM tests t
     LEFT JOIN exam_categories ec ON t.exam_category_id = ec.id
     LEFT JOIN institutes i ON t.institute_id = i.id
     LEFT JOIN users u ON t.created_by = u.id
     WHERE t.id = $1 AND t.is_active = true`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Test not found' });
  }

  // Get test questions (without correct answers for students)
  const questionsResult = await db.query(
    `SELECT q.id, q.question_text, q.question_type, q.options, tq.marks,
            ${req.user.role === 'student' ? 'NULL' : 'q.correct_answer'} as correct_answer,
            ${req.user.role === 'student' ? 'NULL' : 'q.explanation'} as explanation
     FROM test_questions tq
     JOIN questions q ON tq.question_id = q.id
     WHERE tq.test_id = $1
     ORDER BY tq.question_order`,
    [id]
  );

  // Check if user has attempted this test
  let userAttempt = null;
  if (req.user.role === 'student') {
    const attemptResult = await db.query(
      'SELECT * FROM test_attempts WHERE test_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 1',
      [id, req.user.id]
    );
    userAttempt = attemptResult.rows[0] || null;
  }

  res.json({
    test: {
      ...result.rows[0],
      questions: questionsResult.rows,
      user_attempt: userAttempt
    }
  });
}));

// Create test
router.post('/', authenticateToken, requireRole('admin', 'institute'), asyncHandler(async (req, res) => {
  const {
    title,
    description,
    testType,
    examCategoryId,
    durationMinutes,
    totalMarks,
    passingMarks,
    isScheduled,
    scheduledAt,
    questionIds,
    settings
  } = req.body;

  if (!title || !testType || !examCategoryId || !questionIds || questionIds.length === 0) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // Create test
    const testResult = await client.query(
      `INSERT INTO tests (
        title, description, test_type, exam_category_id, duration_minutes,
        total_questions, total_marks, passing_marks, is_scheduled, scheduled_at,
        institute_id, created_by, settings
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING id`,
      [
        title, description, testType, examCategoryId, durationMinutes,
        questionIds.length, totalMarks, passingMarks, isScheduled, 
        scheduledAt && scheduledAt.trim() ? scheduledAt : null,
        req.user.institute_id, req.user.id, JSON.stringify(settings || {})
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

    res.status(201).json({
      message: 'Test created successfully',
      testId
    });

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));

// Start test attempt
router.post('/:id/start', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if test exists and is accessible
  const testResult = await db.query(
    `SELECT t.*, 
            (CASE WHEN t.institute_id IS NULL OR t.institute_id = $2 THEN true ELSE false END) as accessible
     FROM tests t
     WHERE t.id = $1 AND t.is_active = true`,
    [id, req.user.institute_id]
  );

  if (testResult.rows.length === 0 || !testResult.rows[0].accessible) {
    return res.status(404).json({ error: 'Test not found or not accessible' });
  }

  const test = testResult.rows[0];

  // Check if test is scheduled and time is valid
  if (test.is_scheduled && test.scheduled_at && new Date(test.scheduled_at) > new Date()) {
    return res.status(400).json({ error: 'Test is not yet available' });
  }

  // Check if user has already completed this test
  const existingAttempt = await db.query(
    'SELECT id FROM test_attempts WHERE test_id = $1 AND user_id = $2 AND is_completed = true',
    [id, req.user.id]
  );

  if (existingAttempt.rows.length > 0) {
    return res.status(400).json({ error: 'Test already completed' });
  }

  // Create test attempt
  const attemptResult = await db.query(
    `INSERT INTO test_attempts (test_id, user_id, total_questions)
     VALUES ($1, $2, $3)
     RETURNING id, started_at`,
    [id, req.user.id, test.total_questions]
  );

  // Get test questions
  const questionsResult = await db.query(
    `SELECT q.id, q.question_text, q.question_type, q.options, tq.marks
     FROM test_questions tq
     JOIN questions q ON tq.question_id = q.id
     WHERE tq.test_id = $1
     ORDER BY tq.question_order`,
    [id]
  );

  res.json({
    attempt: attemptResult.rows[0],
    test: {
      id: test.id,
      title: test.title,
      duration_minutes: test.duration_minutes,
      total_questions: test.total_questions,
      total_marks: test.total_marks
    },
    questions: questionsResult.rows
  });
}));

// Submit answer
router.post('/:id/answer', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { questionId, answer, timeSpent } = req.body;

  // Get active test attempt
  const attemptResult = await db.query(
    'SELECT id FROM test_attempts WHERE test_id = $1 AND user_id = $2 AND is_completed = false ORDER BY created_at DESC LIMIT 1',
    [id, req.user.id]
  );

  if (attemptResult.rows.length === 0) {
    return res.status(404).json({ error: 'No active test attempt found' });
  }

  const attemptId = attemptResult.rows[0].id;

  // Get correct answer
  const questionResult = await db.query(
    'SELECT correct_answer FROM questions WHERE id = $1',
    [questionId]
  );

  if (questionResult.rows.length === 0) {
    return res.status(404).json({ error: 'Question not found' });
  }

  const correctAnswer = questionResult.rows[0].correct_answer;
  const isCorrect = answer === correctAnswer;

  // Save user answer
  await db.query(
    `INSERT INTO user_answers (test_attempt_id, question_id, user_answer, is_correct, time_taken_seconds)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (test_attempt_id, question_id) 
     DO UPDATE SET user_answer = $3, is_correct = $4, time_taken_seconds = $5`,
    [attemptId, questionId, answer, isCorrect, timeSpent]
  );

  res.json({
    message: 'Answer submitted successfully',
    is_correct: isCorrect
  });
}));

// Submit test
router.post('/:id/submit', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get active test attempt
  const attemptResult = await db.query(
    'SELECT id, started_at FROM test_attempts WHERE test_id = $1 AND user_id = $2 AND is_completed = false ORDER BY created_at DESC LIMIT 1',
    [id, req.user.id]
  );

  if (attemptResult.rows.length === 0) {
    return res.status(404).json({ error: 'No active test attempt found' });
  }

  const attempt = attemptResult.rows[0];
  const durationSeconds = Math.floor((new Date() - new Date(attempt.started_at)) / 1000);

  // Calculate results
  const resultsQuery = await db.query(
    `SELECT 
       COUNT(*) as attempted_questions,
       COUNT(CASE WHEN is_correct THEN 1 END) as correct_answers,
       SUM(CASE WHEN ua.is_correct THEN tq.marks ELSE 0 END) as score
     FROM user_answers ua
     JOIN test_questions tq ON ua.question_id = tq.question_id AND tq.test_id = $1
     WHERE ua.test_attempt_id = $2`,
    [id, attempt.id]
  );

  const results = resultsQuery.rows[0];
  const percentage = results.attempted_questions > 0 
    ? (results.correct_answers / results.attempted_questions) * 100 
    : 0;

  // Update test attempt
  await db.query(
    `UPDATE test_attempts SET
      submitted_at = CURRENT_TIMESTAMP,
      duration_seconds = $1,
      attempted_questions = $2,
      correct_answers = $3,
      score = $4,
      percentage = $5,
      is_completed = true
     WHERE id = $6`,
    [durationSeconds, results.attempted_questions, results.correct_answers, results.score, percentage, attempt.id]
  );

  // Update user progress
  await updateUserProgress(req.user.id, id, results);

  // Get detailed results
  const detailedResults = await db.query(
    `SELECT q.id, q.question_text, q.correct_answer, q.explanation,
            ua.user_answer, ua.is_correct, ua.time_taken_seconds, tq.marks
     FROM questions q
     JOIN test_questions tq ON q.id = tq.question_id
     LEFT JOIN user_answers ua ON q.id = ua.question_id AND ua.test_attempt_id = $1
     WHERE tq.test_id = $2
     ORDER BY tq.question_order`,
    [attempt.id, id]
  );

  res.json({
    message: 'Test submitted successfully',
    results: {
      total_questions: detailedResults.length,
      attempted_questions: parseInt(results.attempted_questions),
      correct_answers: parseInt(results.correct_answers),
      score: parseFloat(results.score),
      percentage: parseFloat(percentage.toFixed(2)),
      duration_seconds: durationSeconds,
      questions: detailedResults.rows
    }
  });
}));

// Get test results
router.get('/:id/results', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT ta.*, t.title, t.total_marks,
            u.first_name || ' ' || u.last_name as user_name
     FROM test_attempts ta
     JOIN tests t ON ta.test_id = t.id
     JOIN users u ON ta.user_id = u.id
     WHERE ta.test_id = $1 AND ta.is_completed = true
     ${req.user.role === 'student' ? 'AND ta.user_id = $2' : ''}
     ORDER BY ta.percentage DESC, ta.submitted_at ASC`,
    req.user.role === 'student' ? [id, req.user.id] : [id]
  );

  res.json({
    results: result.rows
  });
}));

// Helper function to update user progress
async function updateUserProgress(userId, testId, results) {
  // Get test details
  const testResult = await db.query(
    'SELECT exam_category_id FROM tests WHERE id = $1',
    [testId]
  );

  if (testResult.rows.length === 0) return;

  const examCategoryId = testResult.rows[0].exam_category_id;

  // Update or create user progress
  await db.query(
    `INSERT INTO user_progress (user_id, exam_category_id, total_questions_attempted, correct_answers, accuracy_percentage, last_activity_date)
     VALUES ($1, $2, $3, $4, $5, CURRENT_DATE)
     ON CONFLICT (user_id, exam_category_id)
     DO UPDATE SET
       total_questions_attempted = user_progress.total_questions_attempted + $3,
       correct_answers = user_progress.correct_answers + $4,
       accuracy_percentage = (user_progress.correct_answers + $4) * 100.0 / (user_progress.total_questions_attempted + $3),
       last_activity_date = CURRENT_DATE,
       updated_at = CURRENT_TIMESTAMP`,
    [userId, examCategoryId, results.attempted_questions, results.correct_answers, 
     results.attempted_questions > 0 ? (results.correct_answers / results.attempted_questions) * 100 : 0]
  );
}

module.exports = router;