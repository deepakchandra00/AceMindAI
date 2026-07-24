const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const aiService = require('../services/aiService');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

// Upload and process PDF
router.post('/pdf', authenticateToken, requireRole('admin', 'institute'), upload.single('pdf'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file uploaded' });
  }

  const { examCategoryId, subject, difficulty = 3 } = req.body;

  if (!examCategoryId || !subject) {
    return res.status(400).json({ error: 'Exam category and subject are required' });
  }

  try {
    // Read and parse PDF
    const pdfBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(pdfBuffer);
    const pdfText = pdfData.text;

    // Extract questions using AI
    const extractedQuestions = await extractQuestionsFromText(pdfText, subject, examCategoryId, difficulty);

    // Save questions to database
    const savedQuestions = [];
    for (const question of extractedQuestions) {
      try {
        const embedding = await aiService.generateEmbedding(question.text);
        
        const result = await db.query(
          `INSERT INTO questions (
            question_text, question_type, options, correct_answer, explanation,
            difficulty_level, exam_category_id, subject, topic, source,
            embedding, institute_id, created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
          RETURNING id, question_text, question_type`,
          [
            question.text, question.type, JSON.stringify(question.options),
            question.correctAnswer, question.explanation, question.difficulty,
            examCategoryId, subject, question.topic, req.file.originalname,
            JSON.stringify(embedding), req.user.institute_id, req.user.id
          ]
        );

        savedQuestions.push(result.rows[0]);
      } catch (error) {
        console.error('Error saving question:', error);
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      message: `Successfully extracted and saved ${savedQuestions.length} questions`,
      questions: savedQuestions,
      totalExtracted: extractedQuestions.length
    });

  } catch (error) {
    console.error('Error processing PDF:', error);
    
    // Clean up uploaded file on error
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ error: 'Failed to process PDF file' });
  }
}));

// Extract questions from text using AI
async function extractQuestionsFromText(text, subject, examCategoryId, difficulty) {
  try {
    const prompt = `
    Extract multiple choice questions from the following text. 
    Format each question as JSON with the following structure:
    {
      "text": "question text",
      "type": "mcq",
      "options": ["A) option1", "B) option2", "C) option3", "D) option4"],
      "correctAnswer": "A",
      "explanation": "explanation of correct answer",
      "difficulty": ${difficulty},
      "topic": "relevant topic name"
    }

    Subject: ${subject}
    
    Text to extract from:
    ${text.substring(0, 4000)} // Limit text length for API

    Return only valid JSON array of questions.
    `;

    const response = await aiService.generateQuestions('PDF Content', difficulty, 10, subject);
    
    // Process and validate the extracted questions
    const questions = Array.isArray(response) ? response : [];
    
    return questions.map(q => ({
      text: q.question || q.text || '',
      type: 'mcq',
      options: q.options || [],
      correctAnswer: q.correct_answer || q.correctAnswer || 'A',
      explanation: q.explanation || 'No explanation provided',
      difficulty: parseInt(difficulty),
      topic: q.topic || subject
    })).filter(q => q.text && q.options.length >= 4);

  } catch (error) {
    console.error('Error extracting questions with AI:', error);
    return [];
  }
}

// Upload image for questions
router.post('/image', authenticateToken, requireRole('admin', 'institute'), upload.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file uploaded' });
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowedTypes.includes(req.file.mimetype)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Only image files (JPEG, PNG, GIF, WebP) are allowed' });
  }

  try {
    const imageUrl = `/uploads/${req.file.filename}`;
    
    res.json({
      message: 'Image uploaded successfully',
      imageUrl,
      filename: req.file.filename
    });

  } catch (error) {
    console.error('Error processing image:', error);
    
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ error: 'Failed to process image file' });
  }
}));

// Get uploaded file
router.get('/file/:filename', (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(__dirname, '../../uploads', filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  res.sendFile(filePath);
});

// Delete uploaded file
router.delete('/file/:filename', authenticateToken, requireRole('admin', 'institute'), asyncHandler(async (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(__dirname, '../../uploads', filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  try {
    fs.unlinkSync(filePath);
    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ error: 'Failed to delete file' });
  }
}));

// Bulk upload questions from CSV
router.post('/csv', authenticateToken, requireRole('admin', 'institute'), upload.single('csv'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No CSV file uploaded' });
  }

  if (req.file.mimetype !== 'text/csv' && !req.file.originalname.endsWith('.csv')) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Only CSV files are allowed' });
  }

  try {
    const csvContent = fs.readFileSync(req.file.path, 'utf8');
    const questions = parseCSVQuestions(csvContent);

    const savedQuestions = [];
    for (const question of questions) {
      try {
        const embedding = await aiService.generateEmbedding(question.questionText);
        
        const result = await db.query(
          `INSERT INTO questions (
            question_text, question_type, options, correct_answer, explanation,
            difficulty_level, exam_category_id, subject, topic,
            embedding, institute_id, created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          RETURNING id, question_text, question_type`,
          [
            question.questionText, question.questionType, JSON.stringify(question.options),
            question.correctAnswer, question.explanation, question.difficultyLevel,
            question.examCategoryId, question.subject, question.topic,
            JSON.stringify(embedding), req.user.institute_id, req.user.id
          ]
        );

        savedQuestions.push(result.rows[0]);
      } catch (error) {
        console.error('Error saving CSV question:', error);
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      message: `Successfully imported ${savedQuestions.length} questions from CSV`,
      questions: savedQuestions,
      totalProcessed: questions.length
    });

  } catch (error) {
    console.error('Error processing CSV:', error);
    
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({ error: 'Failed to process CSV file' });
  }
}));

// Parse CSV content into questions
function parseCSVQuestions(csvContent) {
  const lines = csvContent.split('\n').filter(line => line.trim());
  const headers = lines[0].split(',').map(h => h.trim());
  const questions = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    
    if (values.length >= headers.length) {
      const question = {};
      headers.forEach((header, index) => {
        question[header] = values[index];
      });

      // Parse options if they exist
      const options = [];
      if (question.optionA) options.push(question.optionA);
      if (question.optionB) options.push(question.optionB);
      if (question.optionC) options.push(question.optionC);
      if (question.optionD) options.push(question.optionD);

      questions.push({
        questionText: question.questionText || question.question,
        questionType: question.questionType || 'mcq',
        options: options,
        correctAnswer: question.correctAnswer || 'A',
        explanation: question.explanation || '',
        difficultyLevel: parseInt(question.difficultyLevel || question.difficulty) || 3,
        examCategoryId: parseInt(question.examCategoryId || question.category) || 1,
        subject: question.subject || 'General',
        topic: question.topic || 'General'
      });
    }
  }

  return questions;
}

module.exports = router;