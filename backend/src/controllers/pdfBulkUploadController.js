const pdfParse = require('pdf-parse');
const { PrismaClient } = require('@prisma/client');
const aiService = require('../services/aiService');
const s3Service = require('../services/s3Service');
const AWS = require('aws-sdk');

const prisma = new PrismaClient();
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_S3_REGION
});

// Check feature access
const checkFeatureAccess = async (req, res, next) => {
  try {
    const { role, id: userId, institute_id } = req.user;
    
    if (role === 'SUPER_ADMIN') {
      return next();
    }
    
    if (role !== 'ADMIN' && role !== 'INSTRUCTOR') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    
    // Check if feature is enabled for institute
    const access = await prisma.$queryRaw`
      SELECT is_enabled FROM feature_access 
      WHERE feature_name = 'pdf_bulk_upload' AND institute_id = ${institute_id}
    `;
    
    if (access.length === 0 || !access[0].is_enabled) {
      return res.status(403).json({ 
        success: false, 
        message: 'PDF bulk upload feature is not enabled for your institute' 
      });
    }
    
    next();
  } catch (error) {
    console.error('Feature access check error:', error);
    res.status(500).json({ success: false, message: 'Access check failed' });
  }
};

// Get all categories with subcategories
const getCategories = async (req, res) => {
  try {
    const categories = await prisma.$queryRaw`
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
    `;

    res.json({ success: true, data: categories });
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

    const category = await prisma.$queryRaw`
      INSERT INTO pdf_categories (name, slug, description)
      VALUES (${name}, ${slug}, ${description})
      RETURNING *
    `;

    res.json({ success: true, data: category[0] });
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

    const subcategory = await prisma.$queryRaw`
      INSERT INTO pdf_subcategories (name, slug, category_id)
      VALUES (${name}, ${slug}, ${categoryId})
      RETURNING *
    `;

    res.json({ success: true, data: subcategory[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ success: false, message: 'Subcategory already exists in this category' });
    }
    console.error('Error adding subcategory:', error);
    res.status(500).json({ success: false, message: 'Failed to add subcategory' });
  }
};

// Bulk PDF upload
const uploadPDFs = async (req, res) => {
  try {
    const { categoryId, subcategoryId } = req.body;
    const files = req.files;
    const { role, id: userId, institute_id } = req.user;

    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: 'No PDF files uploaded' });
    }

    const uploadResults = [];

    for (const file of files) {
      try {
        // Save upload record
        const uploadRecord = await prisma.$queryRaw`
          INSERT INTO pdf_uploads (
            filename, original_name, s3_key, s3_bucket, file_size, mime_type,
            category_id, subcategory_id, uploaded_by, institute_id, processing_status
          )
          VALUES (
            ${file.key.split('/').pop()}, ${file.originalname}, ${file.key}, 
            ${file.bucket}, ${file.size}, ${file.mimetype}, ${parseInt(categoryId)}, 
            ${subcategoryId ? parseInt(subcategoryId) : null}, ${userId}, 
            ${role === 'SUPER_ADMIN' ? null : institute_id}, 'processing'
          )
          RETURNING *
        `;

        uploadResults.push({
          uploadId: uploadRecord[0].id,
          filename: file.originalname,
          status: 'processing'
        });

        // Process PDF in background
        processPDFAsync(uploadRecord[0].id, file.key);
      } catch (fileError) {
        console.error(`Error processing file ${file.originalname}:`, fileError);
        uploadResults.push({
          filename: file.originalname,
          status: 'failed',
          error: fileError.message
        });
      }
    }

    res.json({
      success: true,
      message: `${files.length} PDF(s) uploaded successfully. Processing started.`,
      uploads: uploadResults
    });
  } catch (error) {
    console.error('Error uploading PDFs:', error);
    res.status(500).json({ success: false, message: 'Failed to upload PDFs' });
  }
};

// Process PDF and extract questions using AI
const processPDFAsync = async (uploadId, s3Key) => {
  try {
    // Download PDF from S3
    const pdfObject = await s3.getObject({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: s3Key
    }).promise();
    
    const pdfData = await pdfParse(pdfObject.Body);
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
${extractedText.substring(0, 8000)}
`;

    const aiResponse = await aiService.generateContent(aiPrompt);
    let questions = [];
    
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        questions = JSON.parse(jsonMatch[0]);
      }
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
    }

    // Get upload details
    const upload = await prisma.$queryRaw`
      SELECT * FROM pdf_uploads WHERE id = ${uploadId}
    `;

    if (upload.length === 0) return;

    // Insert questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      await prisma.$queryRaw`
        INSERT INTO pdf_questions (
          upload_id, category_id, subcategory_id, question_text, options, 
          correct_answer, explanation, key_points, question_number
        )
        VALUES (
          ${uploadId}, ${upload[0].category_id}, ${upload[0].subcategory_id},
          ${q.question}, ${JSON.stringify(q.options)}, ${q.answer}, 
          ${q.explanation}, ${JSON.stringify(q.keyPoints || [])}, ${i + 1}
        )
      `;
    }

    // Update upload status
    await prisma.$queryRaw`
      UPDATE pdf_uploads 
      SET processing_status = 'completed', 
          extraction_data = ${JSON.stringify({ questionsCount: questions.length })}
      WHERE id = ${uploadId}
    `;

  } catch (error) {
    console.error('Error processing PDF:', error);
    
    await prisma.$queryRaw`
      UPDATE pdf_uploads 
      SET processing_status = 'failed'
      WHERE id = ${uploadId}
    `;
  }
};

// Get upload status
const getUploadStatus = async (req, res) => {
  try {
    const { uploadId } = req.params;
    
    const upload = await prisma.$queryRaw`
      SELECT 
        u.*,
        COUNT(q.id) as questions_count,
        c.name as category_name,
        s.name as subcategory_name
      FROM pdf_uploads u
      LEFT JOIN pdf_questions q ON u.id = q.upload_id
      LEFT JOIN pdf_categories c ON u.category_id = c.id
      LEFT JOIN pdf_subcategories s ON u.subcategory_id = s.id
      WHERE u.id = ${parseInt(uploadId)}
      GROUP BY u.id, c.name, s.name
    `;

    if (!upload.length) {
      return res.status(404).json({ success: false, message: 'Upload not found' });
    }

    res.json({ success: true, data: upload[0] });
  } catch (error) {
    console.error('Error getting upload status:', error);
    res.status(500).json({ success: false, message: 'Failed to get upload status' });
  }
};

// Get pending uploads for admin approval
const getPendingUploads = async (req, res) => {
  try {
    const uploads = await prisma.$queryRaw`
      SELECT 
        u.*, 
        c.name as category_name,
        s.name as subcategory_name,
        COUNT(q.id) as questions_count
      FROM pdf_uploads u
      LEFT JOIN pdf_categories c ON u.category_id = c.id
      LEFT JOIN pdf_subcategories s ON u.subcategory_id = s.id
      LEFT JOIN pdf_questions q ON u.id = q.upload_id
      WHERE u.processing_status = 'completed' AND u.admin_approved = false
      GROUP BY u.id, c.name, s.name
      ORDER BY u.created_at DESC
    `;

    res.json({ success: true, data: uploads });
  } catch (error) {
    console.error('Error fetching pending uploads:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch pending uploads' });
  }
};

// Approve upload (admin only)
const approveUpload = async (req, res) => {
  try {
    const { uploadId } = req.params;
    const { approved } = req.body;
    const adminId = req.user.id;

    await prisma.$queryRaw`
      UPDATE pdf_uploads 
      SET admin_approved = ${approved}, 
          approved_by = ${adminId}, 
          approved_at = CURRENT_TIMESTAMP
      WHERE id = ${parseInt(uploadId)}
    `;

    if (approved) {
      // Approve all questions from this upload
      await prisma.$queryRaw`
        UPDATE pdf_questions 
        SET is_approved = true, 
            approved_by = ${adminId}, 
            approved_at = CURRENT_TIMESTAMP
        WHERE upload_id = ${parseInt(uploadId)}
      `;
    }

    res.json({ 
      success: true, 
      message: approved ? 'Upload approved successfully' : 'Upload rejected' 
    });
  } catch (error) {
    console.error('Error approving upload:', error);
    res.status(500).json({ success: false, message: 'Failed to approve upload' });
  }
};

// Get approved questions by category
const getApprovedQuestions = async (req, res) => {
  try {
    const { categoryId, subcategoryId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE q.is_approved = true';
    const params = [];

    if (categoryId) {
      whereClause += ` AND q.category_id = $${params.length + 1}`;
      params.push(parseInt(categoryId));
    }

    if (subcategoryId) {
      whereClause += ` AND q.subcategory_id = $${params.length + 1}`;
      params.push(parseInt(subcategoryId));
    }

    const questions = await prisma.$queryRawUnsafe(`
      SELECT 
        q.*, 
        c.name as category_name,
        s.name as subcategory_name
      FROM pdf_questions q
      LEFT JOIN pdf_categories c ON q.category_id = c.id
      LEFT JOIN pdf_subcategories s ON q.subcategory_id = s.id
      ${whereClause}
      ORDER BY q.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, ...params, parseInt(limit), offset);

    res.json({ success: true, data: questions });
  } catch (error) {
    console.error('Error fetching approved questions:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch questions' });
  }
};

// Get available tests (from approved questions)
const getTests = async (req, res) => {
  try {
    const { categoryId, subcategoryId, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE q.is_approved = true';
    const params = [];

    if (categoryId) {
      whereClause += ` AND q.category_id = $${params.length + 1}`;
      params.push(parseInt(categoryId));
    }

    if (subcategoryId) {
      whereClause += ` AND q.subcategory_id = $${params.length + 1}`;
      params.push(parseInt(subcategoryId));
    }

    const tests = await prisma.$queryRawUnsafe(`
      SELECT 
        u.id as upload_id,
        u.original_name as title,
        COUNT(q.id) as total_questions,
        c.name as category_name,
        s.name as subcategory_name,
        u.created_at
      FROM pdf_uploads u
      JOIN pdf_questions q ON u.id = q.upload_id
      LEFT JOIN pdf_categories c ON q.category_id = c.id
      LEFT JOIN pdf_subcategories s ON q.subcategory_id = s.id
      ${whereClause}
      GROUP BY u.id, u.original_name, c.name, s.name, u.created_at
      ORDER BY u.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, ...params, parseInt(limit), offset);

    res.json({ success: true, data: tests });
  } catch (error) {
    console.error('Error fetching tests:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch tests' });
  }
};

// Start test attempt
const startTest = async (req, res) => {
  try {
    const { uploadId } = req.params;
    const userId = req.user.id;

    // Get questions for this upload (approved only)
    const questions = await prisma.$queryRaw`
      SELECT id, question_text, options, question_number
      FROM pdf_questions
      WHERE upload_id = ${parseInt(uploadId)} AND is_approved = true
      ORDER BY question_number
    `;

    if (!questions.length) {
      return res.status(404).json({ success: false, message: 'No approved questions found' });
    }

    res.json({
      success: true,
      data: {
        uploadId: parseInt(uploadId),
        questions: questions,
        totalQuestions: questions.length,
        startTime: new Date()
      }
    });
  } catch (error) {
    console.error('Error starting test:', error);
    res.status(500).json({ success: false, message: 'Failed to start test' });
  }
};

// Submit test
const submitTest = async (req, res) => {
  try {
    const { uploadId } = req.params;
    const { answers, startTime } = req.body; // { questionId: selectedOption }
    const userId = req.user.id;

    // Get correct answers
    const questions = await prisma.$queryRaw`
      SELECT id, correct_answer FROM pdf_questions 
      WHERE upload_id = ${parseInt(uploadId)} AND is_approved = true
    `;

    if (!questions.length) {
      return res.status(404).json({ success: false, message: 'No questions found' });
    }

    // Calculate score
    let correctAnswers = 0;
    const totalQuestions = questions.length;

    questions.forEach(q => {
      if (answers[q.id] === q.correct_answer) {
        correctAnswers++;
      }
    });

    const score = (correctAnswers / totalQuestions) * 100;
    const timeTaken = Math.floor((new Date() - new Date(startTime)) / 1000);

    res.json({
      success: true,
      data: {
        score: score,
        correctAnswers: correctAnswers,
        totalQuestions: totalQuestions,
        timeTaken: timeTaken,
        percentage: Math.round(score)
      }
    });
  } catch (error) {
    console.error('Error submitting test:', error);
    res.status(500).json({ success: false, message: 'Failed to submit test' });
  }
};

// Get test with solutions
const getTestWithSolutions = async (req, res) => {
  try {
    const { uploadId } = req.params;

    const questions = await prisma.$queryRaw`
      SELECT 
        id, question_text, options, correct_answer, 
        explanation, key_points, question_number
      FROM pdf_questions
      WHERE upload_id = ${parseInt(uploadId)} AND is_approved = true
      ORDER BY question_number
    `;

    res.json({ success: true, data: questions });
  } catch (error) {
    console.error('Error fetching test solutions:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch solutions' });
  }
};

module.exports = {
  checkFeatureAccess,
  getCategories,
  addCategory,
  addSubcategory,
  uploadPDFs,
  getUploadStatus,
  getPendingUploads,
  approveUpload,
  getApprovedQuestions,
  getTests,
  startTest,
  submitTest,
  getTestWithSolutions
};