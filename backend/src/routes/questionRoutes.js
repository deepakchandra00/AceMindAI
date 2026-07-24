const express = require('express');
const questionController = require('../controllers/questionController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Public routes
router.get('/', asyncHandler(questionController.getQuestions.bind(questionController)));
router.get('/past', asyncHandler(questionController.getPastQuestions.bind(questionController)));
router.get('/:id', authenticateToken, asyncHandler(questionController.getQuestionById.bind(questionController)));

// Protected routes
router.post('/', authenticateToken, requireRole(['INSTRUCTOR', 'ADMIN', 'SUPER_ADMIN']), asyncHandler(questionController.createQuestion.bind(questionController)));
router.post('/generate', authenticateToken, requireRole(['INSTRUCTOR', 'ADMIN', 'SUPER_ADMIN']), asyncHandler(questionController.generateQuestions.bind(questionController)));
router.put('/:id', authenticateToken, asyncHandler(questionController.updateQuestion.bind(questionController)));
router.delete('/:id', authenticateToken, asyncHandler(questionController.deleteQuestion.bind(questionController)));
router.post('/:questionId/submit', authenticateToken, asyncHandler(questionController.submitAnswer.bind(questionController)));

module.exports = router;