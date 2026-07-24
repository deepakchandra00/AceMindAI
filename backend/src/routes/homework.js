const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const router = express.Router();

// Create homework assignment
router.post('/', authenticateToken, requireRole(['INSTRUCTOR']), async (req, res) => {
  try {
  const {
    title,
    description,
    subject,
    topic,
    dueDate,
    questionIds,
    notes,
    generateAIQuestions
  } = req.body;

  if (!title || !subject || !dueDate) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let finalQuestionIds = questionIds || [];

    // Skip AI generation for now - can be implemented later
    if (generateAIQuestions && topic) {
      // TODO: Implement AI question generation
      console.log('AI question generation requested but not implemented yet');
    }

    // Create homework assignment
    const homeworkResult = await client.query(
      `INSERT INTO homework_assignments (
        title, description, subject, topic, due_date, notes,
        institute_id, created_by, total_questions
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id`,
      [
        title, description, subject, topic, dueDate, notes,
        req.user.institute_id, req.user.id, finalQuestionIds.length
      ]
    );

    const homeworkId = homeworkResult.rows[0].id;

    // Add questions to homework
    for (let i = 0; i < finalQuestionIds.length; i++) {
      await client.query(
        'INSERT INTO homework_questions (homework_id, question_id, question_order) VALUES ($1, $2, $3)',
        [homeworkId, finalQuestionIds[i].id, i + 1]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Homework assignment created successfully',
      homeworkId
    });

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  } catch (error) {
    console.error('Error creating homework:', error);
    res.status(500).json({ error: 'Failed to create homework' });
  }
});

// Get homework assignments for students
router.get('/', authenticateToken, async (req, res) => {
  try {
  const { status = 'all' } = req.query;

  let whereCondition = 'h.institute_id = $1';
  const queryParams = [req.user.institute_id];

  if (status === 'pending') {
    whereCondition += ' AND h.due_date > CURRENT_TIMESTAMP';
  } else if (status === 'overdue') {
    whereCondition += ' AND h.due_date < CURRENT_TIMESTAMP';
  }

  // Mock data for now - replace with actual database query
  const mockHomework = [
    {
      id: 1,
      title: 'UPSC History Assignment',
      description: 'Complete questions on Ancient India',
      subject: 'History',
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      created_by_name: 'Institute Admin',
      is_submitted: false
    }
  ];
  
  const result = { rows: mockHomework };

    res.json({
      homework: result.rows
    });
  } catch (error) {
    console.error('Error fetching homework:', error);
    res.status(500).json({ error: 'Failed to fetch homework' });
  }
});

// Submit homework
router.post('/:id/submit', authenticateToken, async (req, res) => {
  try {
  const { id } = req.params;
  const { answers } = req.body;

  // Check if homework exists and is accessible
  const homeworkResult = await pool.query(
    'SELECT * FROM homework_assignments WHERE id = $1 AND institute_id = $2',
    [id, req.user.institute_id]
  );

  if (homeworkResult.rows.length === 0) {
    return res.status(404).json({ error: 'Homework not found' });
  }

  // Check if already submitted
  const existingSubmission = await pool.query(
    'SELECT id FROM homework_submissions WHERE homework_id = $1 AND user_id = $2',
    [id, req.user.id]
  );

  if (existingSubmission.rows.length > 0) {
    return res.status(400).json({ error: 'Homework already submitted' });
  }

  // Calculate score
  let correctAnswers = 0;
  let totalQuestions = 0;

  for (const answer of answers) {
    const questionResult = await pool.query(
      'SELECT correct_answer FROM questions WHERE id = $1',
      [answer.questionId]
    );

    if (questionResult.rows.length > 0) {
      totalQuestions++;
      if (answer.answer === questionResult.rows[0].correct_answer) {
        correctAnswers++;
      }
    }
  }

  const percentage = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;

  // Save submission
  await pool.query(
    `INSERT INTO homework_submissions (
      homework_id, user_id, answers, correct_answers, total_questions, percentage
    ) VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, req.user.id, JSON.stringify(answers), correctAnswers, totalQuestions, percentage]
  );

  res.json({
    message: 'Homework submitted successfully',
    score: {
      correct_answers: correctAnswers,
      total_questions: totalQuestions,
      percentage: percentage.toFixed(2)
    }
  });
  } catch (error) {
    console.error('Error submitting homework:', error);
    res.status(500).json({ error: 'Failed to submit homework' });
  }
});

module.exports = router;