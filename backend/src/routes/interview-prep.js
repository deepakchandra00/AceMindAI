const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');
const aiService = require('../services/aiService');

const router = express.Router();

// Start interview session
router.post('/start', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionType, jobRole, difficultyLevel } = req.body;
  const userId = req.user.id;

  if (!sessionType || !jobRole) {
    return res.status(400).json({ error: 'Session type and job role are required' });
  }

  // Create AI interviewer persona
  const persona = await generateInterviewerPersona(sessionType, jobRole, difficultyLevel);

  const result = await db.query(`
    INSERT INTO interview_sessions (
      user_id, session_type, job_role, difficulty_level, ai_interviewer_persona
    ) VALUES ($1, $2, $3, $4, $5)
    RETURNING id, started_at
  `, [userId, sessionType, jobRole, difficultyLevel || 3, JSON.stringify(persona)]);

  // Generate opening question
  const openingQuestion = await generateInterviewQuestion(sessionType, jobRole, [], difficultyLevel);

  res.json({
    sessionId: result.rows[0].id,
    persona,
    openingQuestion,
    startedAt: result.rows[0].started_at
  });
}));

// Submit answer and get next question
router.post('/:sessionId/answer', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { answer, questionId } = req.body;
  const userId = req.user.id;

  // Get session
  const sessionResult = await db.query(`
    SELECT * FROM interview_sessions 
    WHERE id = $1 AND user_id = $2 AND status = 'active'
  `, [sessionId, userId]);

  if (sessionResult.rows.length === 0) {
    return res.status(404).json({ error: 'Interview session not found' });
  }

  const session = sessionResult.rows[0];
  const conversationHistory = session.conversation_history || [];

  // Add user answer to history
  conversationHistory.push({
    type: 'answer',
    content: answer,
    questionId,
    timestamp: new Date().toISOString()
  });

  // Generate AI feedback and next question
  const feedback = await generateAnswerFeedback(answer, session.session_type, session.job_role);
  const nextQuestion = await generateInterviewQuestion(
    session.session_type, 
    session.job_role, 
    conversationHistory, 
    session.difficulty_level
  );

  conversationHistory.push({
    type: 'question',
    content: nextQuestion,
    timestamp: new Date().toISOString()
  });

  // Update session
  await db.query(`
    UPDATE interview_sessions 
    SET conversation_history = $1
    WHERE id = $2
  `, [JSON.stringify(conversationHistory), sessionId]);

  res.json({
    feedback,
    nextQuestion,
    conversationLength: conversationHistory.length
  });
}));

// Complete interview session
router.post('/:sessionId/complete', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const userId = req.user.id;

  const sessionResult = await db.query(`
    SELECT * FROM interview_sessions 
    WHERE id = $1 AND user_id = $2 AND status = 'active'
  `, [sessionId, userId]);

  if (sessionResult.rows.length === 0) {
    return res.status(404).json({ error: 'Interview session not found' });
  }

  const session = sessionResult.rows[0];

  // Generate overall feedback and score
  const overallFeedback = await generateOverallFeedback(
    session.conversation_history,
    session.session_type,
    session.job_role
  );

  await db.query(`
    UPDATE interview_sessions 
    SET status = 'completed', 
        completed_at = CURRENT_TIMESTAMP,
        overall_score = $1,
        feedback = $2
    WHERE id = $3
  `, [overallFeedback.score, JSON.stringify(overallFeedback), sessionId]);

  res.json({
    overallScore: overallFeedback.score,
    feedback: overallFeedback,
    sessionDuration: Math.floor((new Date() - new Date(session.started_at)) / 1000 / 60)
  });
}));

// Get interview history
router.get('/history', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  const result = await db.query(`
    SELECT id, session_type, job_role, difficulty_level, overall_score,
           started_at, completed_at, status
    FROM interview_sessions 
    WHERE user_id = $1
    ORDER BY started_at DESC
    LIMIT $2 OFFSET $3
  `, [userId, limit, offset]);

  res.json({ sessions: result.rows });
}));

// Get session details
router.get('/:sessionId', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const userId = req.user.id;

  const result = await db.query(`
    SELECT * FROM interview_sessions 
    WHERE id = $1 AND user_id = $2
  `, [sessionId, userId]);

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Session not found' });
  }

  res.json({ session: result.rows[0] });
}));

// Helper functions
async function generateInterviewerPersona(sessionType, jobRole, difficulty) {
  const prompt = `Create an AI interviewer persona for a ${sessionType} interview for ${jobRole} position. 
  Difficulty level: ${difficulty}/5. Return JSON with: name, background, interview_style, focus_areas.`;

  try {
    const response = await aiService.generateContent(prompt);
    return JSON.parse(response);
  } catch (error) {
    return {
      name: "Alex Johnson",
      background: `Senior ${sessionType} interviewer`,
      interview_style: "Professional and thorough",
      focus_areas: [jobRole, "problem-solving", "communication"]
    };
  }
}

async function generateInterviewQuestion(sessionType, jobRole, history, difficulty) {
  const historyContext = history.slice(-4).map(h => h.content).join('\n');
  
  const prompt = `Generate a ${sessionType} interview question for ${jobRole} position.
  Difficulty: ${difficulty}/5
  Previous context: ${historyContext}
  
  Return a natural, conversational question that builds on the conversation.`;

  try {
    return await aiService.generateContent(prompt);
  } catch (error) {
    const defaultQuestions = {
      hr: "Tell me about yourself and why you're interested in this role.",
      technical: "Can you walk me through your approach to solving complex problems?",
      behavioral: "Describe a challenging situation you faced and how you handled it."
    };
    return defaultQuestions[sessionType] || "What interests you most about this opportunity?";
  }
}

async function generateAnswerFeedback(answer, sessionType, jobRole) {
  const prompt = `Provide constructive feedback on this ${sessionType} interview answer for ${jobRole}:
  
  Answer: "${answer}"
  
  Return JSON with: score (1-10), strengths, improvements, specific_tips.`;

  try {
    const response = await aiService.generateContent(prompt);
    return JSON.parse(response);
  } catch (error) {
    return {
      score: 7,
      strengths: ["Clear communication"],
      improvements: ["Add more specific examples"],
      specific_tips: ["Use the STAR method for better structure"]
    };
  }
}

async function generateOverallFeedback(conversationHistory, sessionType, jobRole) {
  const answers = conversationHistory.filter(h => h.type === 'answer').map(h => h.content);
  
  const prompt = `Analyze this complete ${sessionType} interview for ${jobRole} and provide overall feedback:
  
  Answers: ${answers.join('\n---\n')}
  
  Return JSON with: score (1-100), overall_assessment, key_strengths, areas_for_improvement, next_steps.`;

  try {
    const response = await aiService.generateContent(prompt);
    return JSON.parse(response);
  } catch (error) {
    return {
      score: 75,
      overall_assessment: "Good performance with room for improvement",
      key_strengths: ["Communication skills", "Technical knowledge"],
      areas_for_improvement: ["Provide more specific examples", "Show more enthusiasm"],
      next_steps: ["Practice behavioral questions", "Research company background"]
    };
  }
}

module.exports = router;