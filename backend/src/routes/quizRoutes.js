const express = require('express');
const quizController = require('../controllers/quizController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Public routes
router.get('/', asyncHandler(quizController.getQuizzes.bind(quizController)));
router.get('/:id', authenticateToken, asyncHandler(quizController.getQuizById.bind(quizController)));

// Protected routes
router.post('/', authenticateToken, requireRole(['INSTRUCTOR', 'ADMIN', 'SUPER_ADMIN']), asyncHandler(quizController.createQuiz.bind(quizController)));
router.post('/generate-smart', authenticateToken, asyncHandler(quizController.generateSmartQuiz.bind(quizController)));

// Quiz attempts
router.post('/:id/start', authenticateToken, asyncHandler(quizController.startQuizAttempt.bind(quizController)));
router.post('/attempts/:id/submit', authenticateToken, asyncHandler(quizController.submitQuizAttempt.bind(quizController)));
router.get('/attempts/:id/results', authenticateToken, asyncHandler(quizController.getQuizResults.bind(quizController)));
router.get('/user/history', authenticateToken, asyncHandler(quizController.getUserQuizHistory.bind(quizController)));

module.exports = router;