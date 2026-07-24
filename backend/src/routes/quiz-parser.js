const express = require('express');
const multer = require('multer');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const aiService = require('../services/aiService');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and text files are allowed'));
    }
  }
});

// Parse text to create quiz
router.post('/parse-text', authenticateToken, requireRole('institute', 'admin'), asyncHandler(async (req, res) => {
  const { text, subject, topic, examCategoryId } = req.body;

  if (!text || !subject) {
    return res.status(400).json({ error: 'Text and subject are required' });
  }

  try {
    // Use AI to parse and structure the quiz from text
    const parsedQuestions = await aiService.parseQuizFromText(text, subject, topic);

    const client = await db.getClient();
    const questionIds = [];

    try {
      await client.query('BEGIN');

      // Save parsed questions to database
      for (const question of parsedQuestions) {
        const questionResult = await client.query(
          `INSERT INTO questions (
            question_text, question_type, options, correct_answer, explanation,
            difficulty_level, subject, topic, exam_category_id, institute_id, created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          RETURNING id`,
          [
            question.question_text,
            question.question_type || 'mcq',
            JSON.stringify(question.options),
            question.correct_answer,
            question.explanation || '',
            question.difficulty_level || 3,
            subject,
            topic,
            examCategoryId,
            req.user.institute_id,
            req.user.id
          ]
        );
        questionIds.push(questionResult.rows[0].id);
      }

      await client.query('COMMIT');

      res.json({
        message: 'Quiz parsed and created successfully',
        questionIds,
        totalQuestions: parsedQuestions.length,
        questions: parsedQuestions
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Error parsing quiz:', error);
    res.status(500).json({ error: 'Failed to parse quiz from text' });
  }
}));

// Upload and parse PDF/file
router.post('/parse-file', authenticateToken, requireRole('institute', 'admin'), upload.single('file'), asyncHandler(async (req, res) => {
  const { subject, topic, examCategoryId } = req.body;

  if (!req.file || !subject) {
    return res.status(400).json({ error: 'File and subject are required' });
  }

  try {
    let extractedText = '';

    if (req.file.mimetype === 'text/plain') {
      extractedText = req.file.buffer.toString('utf-8');
    } else if (req.file.mimetype === 'application/pdf') {
      // Extract text from PDF using AI service
      extractedText = await aiService.extractTextFromPDF(req.file.buffer);
    }

    if (!extractedText.trim()) {
      return res.status(400).json({ error: 'No text could be extracted from the file' });
    }

    // Parse the extracted text to create quiz
    const parsedQuestions = await aiService.parseQuizFromText(extractedText, subject, topic);

    const client = await db.getClient();
    const questionIds = [];

    try {
      await client.query('BEGIN');

      // Save parsed questions to database
      for (const question of parsedQuestions) {
        const questionResult = await client.query(
          `INSERT INTO questions (
            question_text, question_type, options, correct_answer, explanation,
            difficulty_level, subject, topic, exam_category_id, institute_id, created_by, source
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          RETURNING id`,
          [
            question.question_text,
            question.question_type || 'mcq',
            JSON.stringify(question.options),
            question.correct_answer,
            question.explanation || '',
            question.difficulty_level || 3,
            subject,
            topic,
            examCategoryId,
            req.user.institute_id,
            req.user.id,
            `Uploaded file: ${req.file.originalname}`
          ]
        );
        questionIds.push(questionResult.rows[0].id);
      }

      await client.query('COMMIT');

      res.json({
        message: 'File parsed and quiz created successfully',
        fileName: req.file.originalname,
        questionIds,
        totalQuestions: parsedQuestions.length,
        questions: parsedQuestions
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Error parsing file:', error);
    res.status(500).json({ error: 'Failed to parse quiz from file' });
  }
}));

// Upload previous year questions manually
router.post('/upload-pyq', authenticateToken, requireRole('institute', 'admin'), asyncHandler(async (req, res) => {
  const {
    questions,
    year,
    examName,
    subject,
    examCategoryId
  } = req.body;

  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: 'Questions array is required' });
  }

  const client = await db.getClient();
  const questionIds = [];

  try {
    await client.query('BEGIN');

    // Save previous year questions
    for (const question of questions) {
      const questionResult = await client.query(
        `INSERT INTO questions (
          question_text, question_type, options, correct_answer, explanation,
          difficulty_level, subject, topic, exam_category_id, year, source,
          institute_id, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING id`,
        [
          question.question_text,
          question.question_type || 'mcq',
          JSON.stringify(question.options),
          question.correct_answer,
          question.explanation || '',
          question.difficulty_level || 3,
          subject,
          question.topic || subject,
          examCategoryId,
          year,
          `${examName} ${year} - Previous Year Question`,
          req.user.role === 'admin' ? null : req.user.institute_id,
          req.user.id
        ]
      );
      questionIds.push(questionResult.rows[0].id);
    }

    await client.query('COMMIT');

    res.json({
      message: 'Previous year questions uploaded successfully',
      questionIds,
      totalQuestions: questions.length
    });

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));

module.exports = router;