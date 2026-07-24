const { Worker } = require('bullmq');
const db = require('../config/database');
const AWS = require('aws-sdk');
const pdfParse = require('pdf-parse');
const axios = require('axios');

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_S3_REGION
});

// Document parsing worker
const parseWorker = new Worker('parse-documents', async (job) => {
  const { documentId, fileKey } = job.data;
  
  try {
    await db.query('UPDATE documents SET status = $1 WHERE id = $2', ['parsing', documentId]);
    
    const s3Object = await s3.getObject({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: fileKey
    }).promise();
    
    const pdfData = await pdfParse(s3Object.Body);
    const chunks = chunkText(pdfData.text, 800);
    
    for (let i = 0; i < chunks.length; i++) {
      await db.query(`
        INSERT INTO document_chunks (document_id, chunk_no, text)
        VALUES ($1, $2, $3)
      `, [documentId, i + 1, chunks[i]]);
    }
    
    await db.query('UPDATE documents SET status = $1, parsed_at = NOW() WHERE id = $2', ['parsed', documentId]);
    
  } catch (error) {
    await db.query('UPDATE documents SET status = $1 WHERE id = $2', ['failed', documentId]);
    throw error;
  }
}, { connection: { host: 'localhost', port: 6379 } });

// AI question generation worker
const aiWorker = new Worker('ai-generate-questions', async (job) => {
  const { jobId, instituteId, count, type } = job.data;
  
  try {
    await db.query('UPDATE ai_generation_jobs SET status = $1, started_at = NOW() WHERE id = $2', ['processing', jobId]);
    
    // Simple mock generation for now
    const questions = [];
    for (let i = 0; i < count; i++) {
      questions.push({
        question_text: `Sample AI generated question ${i + 1}`,
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correct_option_idx: 1,
        explanation: 'This is a sample explanation',
        difficulty: ['easy', 'medium', 'hard'][i % 3],
        confidence: 0.8,
        tags: ['sample', 'ai-generated']
      });
    }
    
    const questionIds = [];
    for (const question of questions) {
      const result = await db.query(`
        INSERT INTO suggested_questions (
          institute_id, question_text, question_type, options, correct_option_idx,
          explanation, confidence, difficulty, tags, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id
      `, [
        instituteId, question.question_text, type, JSON.stringify(question.options),
        question.correct_option_idx, question.explanation, question.confidence,
        question.difficulty, question.tags, 'draft'
      ]);
      questionIds.push(result.rows[0].id);
    }
    
    await db.query(`
      UPDATE ai_generation_jobs 
      SET status = $1, completed_at = NOW(), results_count = $2
      WHERE id = $3
    `, ['completed', questions.length, jobId]);
    
  } catch (error) {
    await db.query('UPDATE ai_generation_jobs SET status = $1, error_message = $2 WHERE id = $3', 
      ['failed', error.message, jobId]);
    throw error;
  }
}, { connection: { host: 'localhost', port: 6379 } });

function chunkText(text, maxTokens = 800) {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const chunks = [];
  let currentChunk = '';
  
  for (const sentence of sentences) {
    const estimatedTokens = (currentChunk + sentence).length / 4;
    
    if (estimatedTokens > maxTokens && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += sentence + '. ';
    }
  }
  
  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
}

module.exports = { parseWorker, aiWorker };