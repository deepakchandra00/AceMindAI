const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const pdfParse = require('pdf-parse');
const aiService = require('../services/aiService');
const db = require('../config/database');

// Configure multer for PDF uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/pdfs');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `pdf-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// Get all categories with subcategories
const getCategories = async (req, res) => {
  try {
    const categories = await db.query(`
      SELECT 
        c.id, c.name, c.slug, c.description,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', s.id,
              'name', s.name,
              'slug', s.slug,
              'paper_count', s.paper_count
            )
          ) FILTER (WHERE s.id IS NOT NULL), 
          '[]'::json
        ) as subcategories
      FROM pdf_categories c
      LEFT JOIN pdf_subcategories s ON c.id = s.category_id
      WHERE c.is_active = true
      GROUP BY c.id, c.name, c.slug, c.description
      ORDER BY c.name
    `);

    res.json({ success: true, data: categories.rows });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
};

// Add new category
const addCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const category = await db.query(
      'INSERT INTO pdf_categories (name, slug, description) VALUES ($1, $2, $3) RETURNING *',
      [name, slug, description]
    );

    res.json({ success: true, data: category.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }
    console.error('Error adding category:', error);
    res.status(500).json({ success: false, message: 'Failed to add category' });
  }
};

// Add new subcategory
const addSubcategory = async (req, res) => {
  try {
    const { name, categoryId } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const subcategory = await db.query(
      'INSERT INTO pdf_subcategories (name, slug, category_id) VALUES ($1, $2, $3) RETURNING *',
      [name, slug, categoryId]
    );

    res.json({ success: true, data: subcategory.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ success: false, message: 'Subcategory already exists in this category' });
    }
    console.error('Error adding subcategory:', error);
    res.status(500).json({ success: false, message: 'Failed to add subcategory' });
  }
};

// Upload PDF and extract questions
const uploadPDF = async (req, res) => {
  try {
    const { categoryId, subcategoryId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ success: false, message: 'No PDF file uploaded' });
    }

    // Save upload record
    const uploadRecord = await db.query(`
      INSERT INTO pdf_uploads (
        filename, original_name, s3_key, s3_bucket, file_size, mime_type,
        category_id, subcategory_id, uploaded_by, processing_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      file.filename, file.originalname, file.path, 'local', 
      file.size, file.mimetype, parseInt(categoryId), 
      subcategoryId ? parseInt(subcategoryId) : null, req.user.id, 'processing'
    ]);

    // Process PDF in background
    processPDFAsync(uploadRecord.rows[0].id, file.path);

    res.json({
      success: true,
      message: 'PDF uploaded successfully. Processing started.',
      uploadId: uploadRecord.rows[0].id
    });
  } catch (error) {
    console.error('Error uploading PDF:', error);
    res.status(500).json({ success: false, message: 'Failed to upload PDF' });
  }
};

// Process PDF and extract questions using AI
const processPDFAsync = async (uploadId, filePath) => {
  try {
    // Extract text from PDF
    const pdfBuffer = await fs.readFile(filePath);
    const pdfData = await pdfParse(pdfBuffer);
    const extractedText = pdfData.text;

    // Use AI to parse questions
    const aiPrompt = `
Extract questions from this exam paper text. Return a JSON array of questions with this exact format:
[
  {
    "question": "Question text here",
    "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
    "answer": "A",
    "explanation": "Explanation of correct answer",
    "keyPoints": ["Key point 1", "Key point 2"]
  }
]

Text to parse:
${extractedText.substring(0, 8000)} // Limit text for AI processing
`;

    const aiResponse = await aiService.generateContent(aiPrompt);
    let questions = [];
    
    try {
      // Try to parse AI response as JSON
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        questions = JSON.parse(jsonMatch[0]);
      }
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
    }

    // Get upload details
    const upload = await db.query('SELECT * FROM pdf_uploads WHERE id = $1', [uploadId]);
    if (upload.rows.length === 0) return;

    // Insert questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      await db.query(`
        INSERT INTO pdf_questions (
          upload_id, category_id, subcategory_id, question_text, options, 
          correct_answer, explanation, key_points, question_number
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [
        uploadId, upload.rows[0].category_id, upload.rows[0].subcategory_id,
        q.question, JSON.stringify(q.options), q.answer, 
        q.explanation, JSON.stringify(q.keyPoints || []), i + 1
      ]);
    }

    // Update upload status
    await db.query(
      'UPDATE pdf_uploads SET processing_status = $1, extraction_data = $2 WHERE id = $3',
      ['completed', JSON.stringify({ questionsCount: questions.length }), uploadId]
    );

  } catch (error) {
    console.error('Error processing PDF:', error);
    
    // Update status to failed
    await db.query('UPDATE pdf_uploads SET processing_status = $1 WHERE id = $2', ['failed', uploadId]);
  }
};

// Get upload status
const getUploadStatus = async (req, res) => {
  try {
    const { uploadId } = req.params;
    
    const upload = await db.query(`
      SELECT 
        u.*,
        COUNT(q.id) as questions_count,
        c.name as category_name,
        s.name as subcategory_name
      FROM pdf_uploads u
      LEFT JOIN pdf_questions q ON u.id = q.upload_id
      LEFT JOIN pdf_categories c ON u.category_id = c.id
      LEFT JOIN pdf_subcategories s ON u.subcategory_id = s.id
      WHERE u.id = $1
      GROUP BY u.id, c.name, s.name
    `, [parseInt(uploadId)]);

    if (upload.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Upload not found' });
    }

    res.json({ success: true, data: upload.rows[0] });
  } catch (error) {
    console.error('Error getting upload status:', error);
    res.status(500).json({ success: false, message: 'Failed to get upload status' });
  }
};

// Get available tests
const getTests = async (req, res) => {
  try {
    const { categoryId, subcategoryId, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE t.is_active = true';
    const params = [];

    if (categoryId) {
      whereClause += ` AND t.category_id = $${params.length + 1}`;
      params.push(parseInt(categoryId));
    }

    if (subcategoryId) {
      whereClause += ` AND t.subcategory_id = $${params.length + 1}`;
      params.push(parseInt(subcategoryId));
    }

    // Return empty array for now since we're using the new bulk upload system
    res.json({ success: true, data: [] });
  } catch (error) {
    console.error('Error fetching tests:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch tests' });
  }
};

// Start test attempt
const startTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const userId = req.user.id;

    // Redirect to new bulk upload system
    res.status(404).json({ success: false, message: 'Use /api/pdf-bulk-upload/tests/:uploadId/start instead' });
  } catch (error) {
    console.error('Error starting test:', error);
    res.status(500).json({ success: false, message: 'Failed to start test' });
  }
};

// Submit test
const submitTest = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const { answers } = req.body; // { questionId: selectedOption }

    // Redirect to new bulk upload system
    res.status(404).json({ success: false, message: 'Use /api/pdf-bulk-upload/tests/:uploadId/submit instead' });
  } catch (error) {
    console.error('Error submitting test:', error);
    res.status(500).json({ success: false, message: 'Failed to submit test' });
  }
};

// Get test with solutions
const getTestWithSolutions = async (req, res) => {
  try {
    const { testId } = req.params;

    // Redirect to new bulk upload system
    res.status(404).json({ success: false, message: 'Use /api/pdf-bulk-upload/tests/:uploadId/solutions instead' });
  } catch (error) {
    console.error('Error fetching test solutions:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch solutions' });
  }
};

module.exports = {
  upload: upload.single('pdf'),
  getCategories,
  addCategory,
  addSubcategory,
  uploadPDF,
  getUploadStatus,
  getTests,
  startTest,
  submitTest,
  getTestWithSolutions
};