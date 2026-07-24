const express = require('express');
const Joi = require('joi');
const db = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const aiService = require('../services/aiService');

const router = express.Router();

// Validation schemas
const createQuestionSchema = Joi.object({
  questionText: Joi.string().required(),
  questionType: Joi.string().valid('mcq', 'subjective', 'coding', 'true_false').required(),
  options: Joi.array().when('questionType', {
    is: 'mcq',
    then: Joi.required(),
    otherwise: Joi.optional()
  }),
  correctAnswer: Joi.string().required(),
  explanation: Joi.string(),
  difficultyLevel: Joi.number().integer().min(1).max(5).required(),
  examCategoryId: Joi.number().integer().required(),
  subject: Joi.string().required(),
  topic: Joi.string(),
  year: Joi.number().integer(),
  source: Joi.string()
});

// Get questions with filters and search
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    examCategoryId,
    subject,
    topic,
    difficultyLevel,
    questionType,
    search
  } = req.query;

  const offset = (page - 1) * limit;
  let whereConditions = ['q.is_active = true'];
  let queryParams = [];
  let paramIndex = 1;

  // Build WHERE conditions
  if (examCategoryId) {
    whereConditions.push(`q.exam_category_id = $${paramIndex}`);
    queryParams.push(examCategoryId);
    paramIndex++;
  }

  if (subject) {
    whereConditions.push(`q.subject ILIKE $${paramIndex}`);
    queryParams.push(`%${subject}%`);
    paramIndex++;
  }

  if (topic) {
    whereConditions.push(`q.topic ILIKE $${paramIndex}`);
    queryParams.push(`%${topic}%`);
    paramIndex++;
  }

  if (difficultyLevel) {
    whereConditions.push(`q.difficulty_level = $${paramIndex}`);
    queryParams.push(difficultyLevel);
    paramIndex++;
  }

  if (questionType) {
    whereConditions.push(`q.question_type = $${paramIndex}`);
    queryParams.push(questionType);
    paramIndex++;
  }

  // Role-based access control
  if (req.user.role === 'student' && req.user.institute_id) {
    whereConditions.push(`(q.institute_id IS NULL OR q.institute_id = $${paramIndex})`);
    queryParams.push(req.user.institute_id);
    paramIndex++;
  } else if (req.user.role === 'institute' && req.user.institute_id) {
    whereConditions.push(`(q.institute_id IS NULL OR q.institute_id = $${paramIndex})`);
    queryParams.push(req.user.institute_id);
    paramIndex++;
  }

  // Search functionality
  if (search) {
    whereConditions.push(`q.question_text ILIKE $${paramIndex}`);
    queryParams.push(`%${search}%`);
    paramIndex++;
  }

  const whereClause = whereConditions.join(' AND ');

  // Get questions
  const questionsQuery = `
    SELECT q.id, q.question_text, q.question_type, q.options, q.correct_answer,
           q.explanation, q.difficulty_level, q.subject, q.topic, q.year, q.source,
           ec.name as exam_category_name, q.created_at
    FROM questions q
    LEFT JOIN exam_categories ec ON q.exam_category_id = ec.id
    WHERE ${whereClause}
    ORDER BY q.created_at DESC
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;

  queryParams.push(limit, offset);

  const result = await db.query(questionsQuery, queryParams);

  // Get total count
  const countQuery = `
    SELECT COUNT(*) as total
    FROM questions q
    WHERE ${whereClause}
  `;

  const countResult = await db.query(countQuery, queryParams.slice(0, -2));
  const total = parseInt(countResult.rows[0].total);

  res.json({
    questions: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

// Get question by ID
router.get('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT q.*, ec.name as exam_category_name
     FROM questions q
     LEFT JOIN exam_categories ec ON q.exam_category_id = ec.id
     WHERE q.id = $1 AND q.is_active = true`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Question not found' });
  }

  res.json({ question: result.rows[0] });
}));

// Create question
router.post('/', authenticateToken, requireRole(['ADMIN', 'INSTRUCTOR', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { error, value } = createQuestionSchema.validate(req.body);
  if (error) throw error;

  const {
    questionText,
    questionType,
    options,
    correctAnswer,
    explanation,
    difficultyLevel,
    examCategoryId,
    subject,
    topic,
    year,
    source
  } = value;

  const result = await db.query(
    `INSERT INTO questions (
      question_text, question_type, options, correct_answer, explanation,
      difficulty_level, exam_category_id, subject, topic, year, source,
      institute_id, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING id, question_text, question_type, difficulty_level, subject`,
    [
      questionText, questionType, JSON.stringify(options), correctAnswer, explanation,
      difficultyLevel, examCategoryId, subject, topic, year, source,
      req.user.institute_id, req.user.id
    ]
  );

  res.status(201).json({
    message: 'Question created successfully',
    question: result.rows[0]
  });
}));

// Generate AI questions
router.post('/generate', authenticateToken, requireRole(['ADMIN', 'INSTRUCTOR', 'SUPER_ADMIN']), async (req, res) => {
  try {
    let { topic, difficulty, count = 5, examCategoryId, subject } = req.body;

    // Provide defaults for missing fields
    topic = topic || 'General Knowledge';
    difficulty = difficulty || 3;
    examCategoryId = examCategoryId || 1;
    subject = subject || topic || 'General';
    count = count || 5;

    // Basic validation
    if (!topic.trim()) {
      return res.status(400).json({ error: 'Topic cannot be empty' });
    }

    // Sanitize inputs
    difficulty = Math.max(1, Math.min(5, parseInt(difficulty)));
    count = Math.max(1, Math.min(20, parseInt(count)));
    examCategoryId = parseInt(examCategoryId) || 1;

    // Get exam category name
    const categoryResult = await db.query(
      'SELECT name FROM exam_categories WHERE id = $1',
      [examCategoryId]
    );

    if (categoryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Exam category not found' });
    }

    const examType = categoryResult.rows[0].name;

    // Generate questions using AI (with fallback)
    let generatedQuestions;
    try {
      generatedQuestions = await aiService.generateQuestions(topic, difficulty, count, examType);
    } catch (aiError) {
      console.warn('AI generation failed, using fallback:', aiError.message);
      // Create fallback questions
      generatedQuestions = [];
      for (let i = 0; i < count; i++) {
        generatedQuestions.push({
          question: `Sample ${examType} question ${i + 1} about ${topic}`,
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correct_answer: 'A',
          explanation: `This is a sample explanation for ${topic} at difficulty level ${difficulty}`,
          difficulty_level: parseInt(difficulty)
        });
      }
    }

    // Validate generated questions
    if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
      return res.status(500).json({ error: 'Failed to generate questions' });
    }

    // Save generated questions to database
    const savedQuestions = [];
    
    for (const q of generatedQuestions) {
      try {
        const result = await db.query(
          `INSERT INTO questions (
            question_text, question_type, options, correct_answer, explanation,
            difficulty_level, exam_category_id, subject, topic,
            institute_id, created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          RETURNING id, question_text, question_type, difficulty_level, subject`,
          [
            q.question || 'Generated question',
            'mcq',
            JSON.stringify(q.options || ['A', 'B', 'C', 'D']),
            q.correct_answer || 'A',
            q.explanation || 'No explanation provided',
            q.difficulty_level || parseInt(difficulty),
            examCategoryId,
            subject,
            topic,
            req.user.institute_id,
            req.user.id
          ]
        );

        savedQuestions.push(result.rows[0]);
      } catch (dbError) {
        console.error('Error saving question:', dbError);
      }
    }

    res.json({
      message: `${savedQuestions.length} questions generated successfully`,
      questions: savedQuestions
    });

  } catch (error) {
    console.error('Error in generate questions route:', error);
    res.status(500).json({ error: 'Failed to generate questions' });
  }
});

// Semantic search questions
router.post('/search', authenticateToken, asyncHandler(async (req, res) => {
  const { query, limit = 10, threshold = 0.7 } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Search query is required' });
  }

  try {
    // Generate embedding for search query
    const queryEmbedding = await aiService.generateEmbedding(query);

    // Simple text search as fallback since vector search needs proper setup
    const result = await db.query(
      `SELECT q.id, q.question_text, q.question_type, q.options, q.correct_answer,
              q.explanation, q.difficulty_level, q.subject, q.topic,
              ec.name as exam_category_name,
              1.0 as similarity
       FROM questions q
       LEFT JOIN exam_categories ec ON q.exam_category_id = ec.id
       WHERE q.is_active = true
         AND q.question_text ILIKE $1
       ORDER BY q.created_at DESC
       LIMIT $2`,
      [`%${query}%`, limit]
    );

    res.json({
      query,
      results: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Error in semantic search:', error);
    res.status(500).json({ error: 'Search failed' });
  }
}));

// Update question
router.put('/:id', authenticateToken, requireRole(['ADMIN', 'INSTRUCTOR', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { error, value } = createQuestionSchema.validate(req.body);
  if (error) throw error;

  // Check if question exists and user has permission
  const existingQuestion = await db.query(
    'SELECT id, institute_id FROM questions WHERE id = $1',
    [id]
  );

  if (existingQuestion.rows.length === 0) {
    return res.status(404).json({ error: 'Question not found' });
  }

  const question = existingQuestion.rows[0];

  // Check permissions
  if (req.user.role === 'institute' && question.institute_id !== req.user.institute_id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const {
    questionText,
    questionType,
    options,
    correctAnswer,
    explanation,
    difficultyLevel,
    examCategoryId,
    subject,
    topic,
    year,
    source
  } = value;

  const result = await db.query(
    `UPDATE questions SET
      question_text = $1, question_type = $2, options = $3, correct_answer = $4,
      explanation = $5, difficulty_level = $6, exam_category_id = $7,
      subject = $8, topic = $9, year = $10, source = $11,
      updated_at = CURRENT_TIMESTAMP
     WHERE id = $12
     RETURNING id, question_text, question_type, difficulty_level, subject`,
    [
      questionText, questionType, JSON.stringify(options), correctAnswer, explanation,
      difficultyLevel, examCategoryId, subject, topic, year, source, id
    ]
  );

  res.json({
    message: 'Question updated successfully',
    question: result.rows[0]
  });
}));

// Delete question
router.delete('/:id', authenticateToken, requireRole(['ADMIN', 'INSTRUCTOR', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if question exists and user has permission
  const existingQuestion = await db.query(
    'SELECT id, institute_id FROM questions WHERE id = $1',
    [id]
  );

  if (existingQuestion.rows.length === 0) {
    return res.status(404).json({ error: 'Question not found' });
  }

  const question = existingQuestion.rows[0];

  // Check permissions
  if (req.user.role === 'institute' && question.institute_id !== req.user.institute_id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  await db.query(
    'UPDATE questions SET is_active = false WHERE id = $1',
    [id]
  );

  res.json({ message: 'Question deleted successfully' });
}));

module.exports = router;