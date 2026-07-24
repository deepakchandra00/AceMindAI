const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');

const router = express.Router();

// Start adaptive test
router.post('/start', authenticateToken, asyncHandler(async (req, res) => {
  const { testId, initialDifficulty = 3.0 } = req.body;
  const userId = req.user.id;

  if (!testId) {
    return res.status(400).json({ error: 'Test ID is required' });
  }

  // Check if test exists
  const testResult = await db.query(`
    SELECT * FROM tests WHERE id = $1 AND is_active = true
  `, [testId]);

  if (testResult.rows.length === 0) {
    return res.status(404).json({ error: 'Test not found' });
  }

  // Create adaptive session
  const sessionResult = await db.query(`
    INSERT INTO adaptive_test_sessions (user_id, test_id, current_difficulty)
    VALUES ($1, $2, $3)
    RETURNING id
  `, [userId, testId, initialDifficulty]);

  const sessionId = sessionResult.rows[0].id;

  // Get first question based on initial difficulty
  const firstQuestion = await getNextAdaptiveQuestion(sessionId, initialDifficulty);

  res.json({
    sessionId,
    currentDifficulty: initialDifficulty,
    question: firstQuestion
  });
}));

// Submit answer and get next question
router.post('/:sessionId/answer', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { questionId, answer, timeSpent } = req.body;
  const userId = req.user.id;

  // Get session
  const sessionResult = await db.query(`
    SELECT * FROM adaptive_test_sessions WHERE id = $1 AND user_id = $2
  `, [sessionId, userId]);

  if (sessionResult.rows.length === 0) {
    return res.status(404).json({ error: 'Session not found' });
  }

  const session = sessionResult.rows[0];

  // Get question details and correct answer
  const questionResult = await db.query(`
    SELECT q.*, qdc.calibrated_difficulty
    FROM questions q
    LEFT JOIN question_difficulty_calibration qdc ON q.id = qdc.question_id
    WHERE q.id = $1
  `, [questionId]);

  if (questionResult.rows.length === 0) {
    return res.status(404).json({ error: 'Question not found' });
  }

  const question = questionResult.rows[0];
  const isCorrect = answer === question.correct_answer;
  const questionDifficulty = question.calibrated_difficulty || question.difficulty_level;

  // Update question calibration data
  await updateQuestionCalibration(questionId, isCorrect, timeSpent);

  // Calculate new difficulty using adaptive algorithm
  const newDifficulty = calculateNewDifficulty(
    session.current_difficulty,
    questionDifficulty,
    isCorrect,
    timeSpent
  );

  // Update session with new difficulty and performance metrics
  const difficultyHistory = session.difficulty_history || [];
  difficultyHistory.push({
    questionId,
    difficulty: questionDifficulty,
    isCorrect,
    timeSpent,
    newDifficulty,
    timestamp: new Date().toISOString()
  });

  const questionSequence = session.question_sequence || [];
  questionSequence.push({
    questionId,
    difficulty: questionDifficulty,
    isCorrect,
    timeSpent
  });

  await db.query(`
    UPDATE adaptive_test_sessions 
    SET current_difficulty = $1,
        difficulty_history = $2,
        question_sequence = $3,
        performance_metrics = $4
    WHERE id = $5
  `, [
    newDifficulty,
    JSON.stringify(difficultyHistory),
    JSON.stringify(questionSequence),
    JSON.stringify(calculatePerformanceMetrics(questionSequence)),
    sessionId
  ]);

  // Check if test should end (based on convergence or question limit)
  const shouldEnd = shouldEndAdaptiveTest(questionSequence, difficultyHistory);

  if (shouldEnd) {
    const finalResults = await finalizeAdaptiveTest(sessionId);
    return res.json({
      testCompleted: true,
      finalResults,
      isCorrect,
      explanation: question.explanation
    });
  }

  // Get next question
  const nextQuestion = await getNextAdaptiveQuestion(sessionId, newDifficulty);

  res.json({
    testCompleted: false,
    currentDifficulty: newDifficulty,
    isCorrect,
    explanation: question.explanation,
    nextQuestion
  });
}));

// Get adaptive test results
router.get('/:sessionId/results', authenticateToken, asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const userId = req.user.id;

  const result = await db.query(`
    SELECT ats.*, t.title as test_title
    FROM adaptive_test_sessions ats
    JOIN tests t ON ats.test_id = t.id
    WHERE ats.id = $1 AND ats.user_id = $2
  `, [sessionId, userId]);

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Session not found' });
  }

  res.json({ session: result.rows[0] });
}));

// Helper functions
async function getNextAdaptiveQuestion(sessionId, targetDifficulty) {
  // Get questions already used in this session
  const sessionResult = await db.query(`
    SELECT question_sequence FROM adaptive_test_sessions WHERE id = $1
  `, [sessionId]);

  const usedQuestionIds = (sessionResult.rows[0]?.question_sequence || [])
    .map(q => q.questionId);

  const excludeClause = usedQuestionIds.length > 0 
    ? `AND q.id NOT IN (${usedQuestionIds.map((_, i) => `$${i + 2}`).join(',')})`
    : '';

  // Find question closest to target difficulty
  const result = await db.query(`
    SELECT q.*, 
           COALESCE(qdc.calibrated_difficulty, q.difficulty_level) as effective_difficulty,
           ABS(COALESCE(qdc.calibrated_difficulty, q.difficulty_level) - $1) as difficulty_distance
    FROM questions q
    LEFT JOIN question_difficulty_calibration qdc ON q.id = qdc.question_id
    WHERE q.is_active = true ${excludeClause}
    ORDER BY difficulty_distance ASC, RANDOM()
    LIMIT 1
  `, [targetDifficulty, ...usedQuestionIds]);

  if (result.rows.length === 0) {
    throw new Error('No more questions available');
  }

  const question = result.rows[0];
  return {
    id: question.id,
    question_text: question.question_text,
    question_type: question.question_type,
    options: question.options,
    difficulty: question.effective_difficulty
  };
}

function calculateNewDifficulty(currentDifficulty, questionDifficulty, isCorrect, timeSpent) {
  // Adaptive algorithm based on IRT (Item Response Theory)
  const learningRate = 0.3;
  const timeBonus = timeSpent < 30 ? 0.1 : timeSpent > 120 ? -0.1 : 0;
  
  let adjustment = 0;
  
  if (isCorrect) {
    // Increase difficulty if answered correctly
    adjustment = learningRate * (questionDifficulty - currentDifficulty + 0.5) + timeBonus;
  } else {
    // Decrease difficulty if answered incorrectly
    adjustment = learningRate * (questionDifficulty - currentDifficulty - 0.5);
  }

  const newDifficulty = Math.max(1.0, Math.min(5.0, currentDifficulty + adjustment));
  return Math.round(newDifficulty * 100) / 100; // Round to 2 decimal places
}

function calculatePerformanceMetrics(questionSequence) {
  if (questionSequence.length === 0) return {};

  const totalQuestions = questionSequence.length;
  const correctAnswers = questionSequence.filter(q => q.isCorrect).length;
  const accuracy = (correctAnswers / totalQuestions) * 100;
  
  const avgDifficulty = questionSequence.reduce((sum, q) => sum + q.difficulty, 0) / totalQuestions;
  const avgTimeSpent = questionSequence.reduce((sum, q) => sum + q.timeSpent, 0) / totalQuestions;
  
  // Calculate ability estimate using simple IRT
  const abilityEstimate = avgDifficulty + (accuracy > 50 ? 0.5 : -0.5);

  return {
    totalQuestions,
    correctAnswers,
    accuracy: Math.round(accuracy * 100) / 100,
    avgDifficulty: Math.round(avgDifficulty * 100) / 100,
    avgTimeSpent: Math.round(avgTimeSpent),
    abilityEstimate: Math.round(abilityEstimate * 100) / 100
  };
}

function shouldEndAdaptiveTest(questionSequence, difficultyHistory) {
  // End test after 20 questions or when difficulty converges
  if (questionSequence.length >= 20) return true;
  
  if (difficultyHistory.length >= 5) {
    const recentDifficulties = difficultyHistory.slice(-5).map(h => h.newDifficulty);
    const variance = calculateVariance(recentDifficulties);
    
    // End if difficulty has converged (low variance)
    if (variance < 0.1) return true;
  }

  return false;
}

function calculateVariance(numbers) {
  const mean = numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
  const squaredDiffs = numbers.map(num => Math.pow(num - mean, 2));
  return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / numbers.length;
}

async function updateQuestionCalibration(questionId, isCorrect, timeSpent) {
  await db.query(`
    INSERT INTO question_difficulty_calibration (
      question_id, total_attempts, correct_attempts, response_time_avg_seconds
    ) VALUES ($1, 1, $2, $3)
    ON CONFLICT (question_id) DO UPDATE SET
      total_attempts = question_difficulty_calibration.total_attempts + 1,
      correct_attempts = question_difficulty_calibration.correct_attempts + $2,
      response_time_avg_seconds = (
        question_difficulty_calibration.response_time_avg_seconds * question_difficulty_calibration.total_attempts + $3
      ) / (question_difficulty_calibration.total_attempts + 1),
      last_calibrated_at = CURRENT_TIMESTAMP
  `, [questionId, isCorrect ? 1 : 0, timeSpent]);

  // Recalibrate difficulty based on performance data
  const calibrationResult = await db.query(`
    SELECT total_attempts, correct_attempts, response_time_avg_seconds
    FROM question_difficulty_calibration
    WHERE question_id = $1
  `, [questionId]);

  if (calibrationResult.rows.length > 0) {
    const { total_attempts, correct_attempts, response_time_avg_seconds } = calibrationResult.rows[0];
    
    if (total_attempts >= 10) { // Only calibrate after sufficient data
      const successRate = correct_attempts / total_attempts;
      const timeComplexity = response_time_avg_seconds > 60 ? 0.5 : 0;
      
      // Calculate new difficulty (1-5 scale)
      let newDifficulty = 3.0; // baseline
      
      if (successRate > 0.8) newDifficulty = 2.0; // Too easy
      else if (successRate > 0.6) newDifficulty = 2.5;
      else if (successRate > 0.4) newDifficulty = 3.0;
      else if (successRate > 0.2) newDifficulty = 3.5;
      else newDifficulty = 4.0; // Too hard
      
      newDifficulty += timeComplexity;
      newDifficulty = Math.max(1.0, Math.min(5.0, newDifficulty));

      await db.query(`
        UPDATE question_difficulty_calibration 
        SET calibrated_difficulty = $1
        WHERE question_id = $2
      `, [newDifficulty, questionId]);
    }
  }
}

async function finalizeAdaptiveTest(sessionId) {
  const sessionResult = await db.query(`
    SELECT * FROM adaptive_test_sessions WHERE id = $1
  `, [sessionId]);

  const session = sessionResult.rows[0];
  const metrics = session.performance_metrics || {};

  // Create a regular test attempt record for compatibility
  await db.query(`
    INSERT INTO test_attempts (
      test_id, user_id, total_questions, attempted_questions, correct_answers,
      score, percentage, is_completed, answers
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, true, $8)
  `, [
    session.test_id,
    session.user_id,
    metrics.totalQuestions || 0,
    metrics.totalQuestions || 0,
    metrics.correctAnswers || 0,
    metrics.abilityEstimate * 20 || 0, // Scale ability to 0-100
    metrics.accuracy || 0,
    JSON.stringify(session.question_sequence || [])
  ]);

  return {
    abilityEstimate: metrics.abilityEstimate,
    accuracy: metrics.accuracy,
    totalQuestions: metrics.totalQuestions,
    avgDifficulty: metrics.avgDifficulty,
    performanceLevel: getPerformanceLevel(metrics.abilityEstimate)
  };
}

function getPerformanceLevel(abilityEstimate) {
  if (abilityEstimate >= 4.5) return 'Expert';
  if (abilityEstimate >= 3.5) return 'Advanced';
  if (abilityEstimate >= 2.5) return 'Intermediate';
  if (abilityEstimate >= 1.5) return 'Beginner';
  return 'Novice';
}

module.exports = router;