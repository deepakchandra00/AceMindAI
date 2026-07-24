const db = require('../config/database');
const multer = require('multer');
const crypto = require('crypto');

class AIContentController {
  // Upload documents (simplified without S3)
  async uploadDocuments(req, res) {
    try {
      const { instituteId } = req.params;
      const files = req.files;

      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files uploaded' });
      }

      const uploadResults = [];

      for (const file of files) {
        const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');
        
        // Save to database (mock S3 storage)
        const result = await db.query(`
          INSERT INTO documents (institute_id, file_key, original_filename, file_size, mime_type, sha256, uploaded_by, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7, 'parsed')
          RETURNING id
        `, [instituteId, `mock/${file.originalname}`, file.originalname, file.size, file.mimetype, fileHash, req.user.id]);

        const documentId = result.rows[0].id;

        // Create mock chunks
        await db.query(`
          INSERT INTO document_chunks (document_id, chunk_no, text)
          VALUES ($1, 1, $2), ($1, 2, $3)
        `, [documentId, 'Sample chunk 1 from ' + file.originalname, 'Sample chunk 2 from ' + file.originalname]);

        uploadResults.push({
          filename: file.originalname,
          status: 'uploaded',
          documentId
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

  // Get document preview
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
        SELECT id, chunk_no, text, metadata
        FROM document_chunks
        WHERE document_id = $1
        ORDER BY chunk_no
        LIMIT 10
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

  // Get documents list
  async getDocuments(req, res) {
    try {
      const { instituteId } = req.params;

      const result = await db.query(`
        SELECT d.*, u.first_name || ' ' || u.last_name as uploaded_by_name,
               COUNT(dc.id) as chunks_count
        FROM documents d
        LEFT JOIN users u ON d.uploaded_by = u.id
        LEFT JOIN document_chunks dc ON d.id = dc.document_id
        WHERE d.institute_id = $1
        GROUP BY d.id, u.first_name, u.last_name 
        ORDER BY d.created_at DESC
      `, [instituteId]);

      res.json({ documents: result.rows });
    } catch (error) {
      console.error('Get documents error:', error);
      res.status(500).json({ error: 'Failed to fetch documents' });
    }
  }

  // Generate AI questions (simplified)
  async generateQuestions(req, res) {
    try {
      const { instituteId } = req.params;
      const { count = 10, type = 'mcq' } = req.body;

      // Create generation job
      const jobResult = await db.query(`
        INSERT INTO ai_generation_jobs (institute_id, created_by, job_type, parameters, status)
        VALUES ($1, $2, 'questions', $3, 'processing')
        RETURNING id
      `, [instituteId, req.user.id, JSON.stringify({ count, type })]);

      const jobId = jobResult.rows[0].id;

      // Generate mock questions immediately
      const questions = [];
      for (let i = 0; i < count; i++) {
        const questionResult = await db.query(`
          INSERT INTO suggested_questions (
            institute_id, generated_by, question_text, question_type, options, 
            correct_option_idx, explanation, confidence, difficulty, tags, status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          RETURNING id
        `, [
          instituteId, req.user.id,
          `AI Generated Question ${i + 1}: What is the capital of India?`,
          type,
          JSON.stringify(['Mumbai', 'New Delhi', 'Kolkata', 'Chennai']),
          1, // New Delhi is correct
          'New Delhi is the capital city of India, serving as the seat of government.',
          0.85,
          ['easy', 'medium', 'hard'][i % 3],
          ['geography', 'india', 'capitals'],
          'draft'
        ]);
        questions.push(questionResult.rows[0].id);
      }

      // Update job as completed
      await db.query(`
        UPDATE ai_generation_jobs 
        SET status = 'completed', completed_at = NOW(), results_count = $1
        WHERE id = $2
      `, [count, jobId]);

      res.json({
        success: true,
        jobId,
        message: 'Question generation completed',
        questionsGenerated: count
      });
    } catch (error) {
      console.error('Generate questions error:', error);
      res.status(500).json({ error: 'Failed to generate questions' });
    }
  }

  // Get AI job status
  async getJobStatus(req, res) {
    try {
      const { jobId } = req.params;

      const result = await db.query('SELECT * FROM ai_generation_jobs WHERE id = $1', [jobId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Job not found' });
      }

      res.json({ job: result.rows[0] });
    } catch (error) {
      console.error('Get job status error:', error);
      res.status(500).json({ error: 'Failed to fetch job status' });
    }
  }

  // Get suggested questions
  async getSuggestedQuestions(req, res) {
    try {
      const { instituteId } = req.params;
      const { status = 'draft' } = req.query;

      const result = await db.query(`
        SELECT sq.*, u.first_name || ' ' || u.last_name as generated_by_name
        FROM suggested_questions sq
        LEFT JOIN users u ON sq.generated_by = u.id
        WHERE sq.institute_id = $1 AND sq.status = $2
        ORDER BY sq.created_at DESC
      `, [instituteId, status]);

      res.json({ questions: result.rows });
    } catch (error) {
      console.error('Get suggested questions error:', error);
      res.status(500).json({ error: 'Failed to fetch suggested questions' });
    }
  }

  // Edit suggested question
  async editSuggestedQuestion(req, res) {
    try {
      const { questionId } = req.params;
      const { questionText, difficulty } = req.body;

      const result = await db.query(`
        UPDATE suggested_questions 
        SET question_text = $1, difficulty = $2, updated_at = NOW()
        WHERE id = $3
        RETURNING *
      `, [questionText, difficulty, questionId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Question not found' });
      }

      res.json({ success: true, question: result.rows[0] });
    } catch (error) {
      console.error('Edit suggested question error:', error);
      res.status(500).json({ error: 'Failed to edit question' });
    }
  }

  // Update question status
  async updateQuestionStatus(req, res) {
    try {
      const { questionId } = req.params;
      const { status } = req.body;

      const result = await db.query(`
        UPDATE suggested_questions 
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `, [status, questionId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Question not found' });
      }

      res.json({ success: true, question: result.rows[0] });
    } catch (error) {
      console.error('Update question status error:', error);
      res.status(500).json({ error: 'Failed to update question status' });
    }
  }
}

module.exports = new AIContentController();