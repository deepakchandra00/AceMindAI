const db = require('../config/database');
const multer = require('multer');
const AWS = require('aws-sdk');
const crypto = require('crypto');
const pdfParse = require('pdf-parse');
const { Queue } = require('bullmq');

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_S3_REGION
});

// Configure BullMQ queues
const parseQueue = new Queue('parse-documents', { connection: { host: 'localhost', port: 6379 } });
const embedQueue = new Queue('embed-chunks', { connection: { host: 'localhost', port: 6379 } });
const aiQueue = new Queue('ai-generate-questions', { connection: { host: 'localhost', port: 6379 } });

class AIContentController {
  // Upload documents (PDFs)
  async uploadDocuments(req, res) {
    try {
      const { instituteId } = req.params;
      const files = req.files;

      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files uploaded' });
      }

      const uploadResults = [];

      for (const file of files) {
        // Generate file hash
        const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');
        
        // Check for duplicates
        const existing = await db.query('SELECT id FROM documents WHERE sha256 = $1', [fileHash]);
        if (existing.rows.length > 0) {
          uploadResults.push({ 
            filename: file.originalname, 
            status: 'duplicate',
            documentId: existing.rows[0].id 
          });
          continue;
        }

        // Upload to S3
        const fileKey = `institutes/${instituteId}/documents/${Date.now()}-${file.originalname}`;
        
        const uploadParams = {
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: fileKey,
          Body: file.buffer,
          ContentType: file.mimetype
        };

        await s3.upload(uploadParams).promise();

        // Save to database
        const result = await db.query(`
          INSERT INTO documents (institute_id, file_key, original_filename, file_size, mime_type, sha256, uploaded_by)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING id
        `, [instituteId, fileKey, file.originalname, file.size, file.mimetype, fileHash, req.user.id]);

        const documentId = result.rows[0].id;

        // Enqueue parsing job
        await parseQueue.add('parse-document', {
          documentId,
          fileKey,
          instituteId
        });

        uploadResults.push({
          filename: file.originalname,
          status: 'uploaded',
          documentId,
          parseJobQueued: true
        });
      }

      res.json({
        success: true,
        results: uploadResults,
        message: `${uploadResults.length} files processed`
      });
    } catch (error) {
      console.error('Upload documents error:', error);
      res.status(500).json({ error: 'Failed to upload documents' });
    }
  }

  // Get documents list
  async getDocuments(req, res) {
    try {
      const { instituteId } = req.params;
      const { status, page = 1, limit = 20 } = req.query;

      let query = `
        SELECT d.*, u.first_name || ' ' || u.last_name as uploaded_by_name,
               COUNT(dc.id) as chunks_count
        FROM documents d
        LEFT JOIN users u ON d.uploaded_by = u.id
        LEFT JOIN document_chunks dc ON d.id = dc.document_id
        WHERE d.institute_id = $1
      `;
      
      const params = [instituteId];
      let paramCount = 1;

      if (status) {
        query += ` AND d.status = $${++paramCount}`;
        params.push(status);
      }

      query += ` GROUP BY d.id, u.first_name, u.last_name ORDER BY d.created_at DESC`;
      query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
      params.push(limit, (page - 1) * limit);

      const result = await db.query(query, params);

      res.json({
        documents: result.rows,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      });
    } catch (error) {
      console.error('Get documents error:', error);
      res.status(500).json({ error: 'Failed to fetch documents' });
    }
  }

  // Get document preview with chunks
  async getDocumentPreview(req, res) {
    try {
      const { documentId } = req.params;

      const docResult = await db.query(`
        SELECT d.*, u.first_name || ' ' || u.last_name as uploaded_by_name
        FROM documents d
        LEFT JOIN users u ON d.uploaded_by = u.id
        WHERE d.id = $1
      `, [documentId]);

      if (docResult.rows.length === 0) {
        return res.status(404).json({ error: 'Document not found' });
      }

      const chunksResult = await db.query(`
        SELECT id, chunk_no, page_no, text, metadata
        FROM document_chunks
        WHERE document_id = $1
        ORDER BY chunk_no
        LIMIT 50
      `, [documentId]);

      res.json({
        document: docResult.rows[0],
        chunks: chunksResult.rows
      });
    } catch (error) {
      console.error('Get document preview error:', error);
      res.status(500).json({ error: 'Failed to fetch document preview' });
    }
  }

  // Generate AI questions
  async generateQuestions(req, res) {
    try {
      const { instituteId } = req.params;
      const { 
        sources = [], 
        topics = [], 
        count = 10, 
        difficultyMix = { easy: 40, medium: 40, hard: 20 },
        type = 'mcq',
        modelId = 'openai-gpt-4'
      } = req.body;

      // Check AI quota
      const quotaResult = await db.query(`
        SELECT monthly_limit, current_usage 
        FROM ai_quotas 
        WHERE institute_id = $1 AND quota_type = 'questions'
      `, [instituteId]);

      if (quotaResult.rows.length > 0) {
        const quota = quotaResult.rows[0];
        if (quota.current_usage + count > quota.monthly_limit) {
          return res.status(429).json({ 
            error: 'AI quota exceeded',
            usage: quota.current_usage,
            limit: quota.monthly_limit
          });
        }
      }

      // Create generation job
      const jobResult = await db.query(`
        INSERT INTO ai_generation_jobs (institute_id, created_by, job_type, parameters)
        VALUES ($1, $2, 'questions', $3)
        RETURNING id
      `, [instituteId, req.user.id, JSON.stringify({
        sources, topics, count, difficultyMix, type, modelId
      })]);

      const jobId = jobResult.rows[0].id;

      // Enqueue AI generation
      await aiQueue.add('generate-questions', {
        jobId,
        instituteId,
        sources,
        topics,
        count,
        difficultyMix,
        type,
        modelId
      });

      res.json({
        success: true,
        jobId,
        message: 'Question generation started',
        estimatedTime: Math.ceil(count / 10) * 30 // seconds
      });
    } catch (error) {
      console.error('Generate questions error:', error);
      res.status(500).json({ error: 'Failed to start question generation' });
    }
  }

  // Get AI job status
  async getJobStatus(req, res) {
    try {
      const { jobId } = req.params;

      const result = await db.query(`
        SELECT * FROM ai_generation_jobs WHERE id = $1
      `, [jobId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Job not found' });
      }

      const job = result.rows[0];

      // If completed, get generated questions
      let questions = [];
      if (job.status === 'completed') {
        const questionsResult = await db.query(`
          SELECT id, question_text, options, correct_option_idx, explanation, confidence, difficulty, tags
          FROM suggested_questions
          WHERE id = ANY(
            SELECT unnest(string_to_array(parameters->>'result_ids', ',')::int[])
            FROM ai_generation_jobs WHERE id = $1
          )
          ORDER BY created_at DESC
        `, [jobId]);
        questions = questionsResult.rows;
      }

      res.json({
        job,
        questions: questions.slice(0, 10), // Preview first 10
        totalQuestions: questions.length
      });
    } catch (error) {
      console.error('Get job status error:', error);
      res.status(500).json({ error: 'Failed to fetch job status' });
    }
  }

  // Get suggested questions
  async getSuggestedQuestions(req, res) {
    try {
      const { instituteId } = req.params;
      const { status = 'draft', page = 1, limit = 20 } = req.query;

      const result = await db.query(`
        SELECT sq.*, u.first_name || ' ' || u.last_name as generated_by_name
        FROM suggested_questions sq
        LEFT JOIN users u ON sq.generated_by = u.id
        WHERE sq.institute_id = $1 AND sq.status = $2
        ORDER BY sq.created_at DESC
        LIMIT $3 OFFSET $4
      `, [instituteId, status, limit, (page - 1) * limit]);

      res.json({
        questions: result.rows,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      });
    } catch (error) {
      console.error('Get suggested questions error:', error);
      res.status(500).json({ error: 'Failed to fetch suggested questions' });
    }
  }

  // Edit suggested question
  async editSuggestedQuestion(req, res) {
    try {
      const { questionId } = req.params;
      const { 
        questionText, 
        options, 
        correctOptionIdx, 
        correctAnswer,
        explanation, 
        difficulty, 
        tags 
      } = req.body;

      const result = await db.query(`
        UPDATE suggested_questions 
        SET question_text = $1, options = $2, correct_option_idx = $3, 
            correct_answer = $4, explanation = $5, difficulty = $6, tags = $7,
            updated_at = NOW()
        WHERE id = $8
        RETURNING *
      `, [questionText, JSON.stringify(options), correctOptionIdx, correctAnswer, explanation, difficulty, tags, questionId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Question not found' });
      }

      // Log audit event
      await db.query(`
        SELECT log_audit_event($1, 'edit', 'suggested_question', $2, $3, $4, $5, $6)
      `, [
        req.user.id,
        questionId,
        JSON.stringify({ action: 'edit_question' }),
        'Question edited by curator',
        req.ip,
        req.get('User-Agent')
      ]);

      res.json({
        success: true,
        question: result.rows[0]
      });
    } catch (error) {
      console.error('Edit suggested question error:', error);
      res.status(500).json({ error: 'Failed to edit question' });
    }
  }

  // Approve/reject suggested question
  async updateQuestionStatus(req, res) {
    try {
      const { questionId } = req.params;
      const { status, reason } = req.body;

      if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }

      const result = await db.query(`
        UPDATE suggested_questions 
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `, [status, questionId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Question not found' });
      }

      // Log audit event
      await db.query(`
        SELECT log_audit_event($1, $2, 'suggested_question', $3, $4, $5, $6, $7)
      `, [
        req.user.id,
        status,
        questionId,
        JSON.stringify({ status, reason }),
        reason || `Question ${status}`,
        req.ip,
        req.get('User-Agent')
      ]);

      res.json({
        success: true,
        question: result.rows[0],
        message: `Question ${status} successfully`
      });
    } catch (error) {
      console.error('Update question status error:', error);
      res.status(500).json({ error: 'Failed to update question status' });
    }
  }
}

module.exports = new AIContentController();