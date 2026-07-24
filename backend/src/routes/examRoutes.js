const express = require('express');
const examController = require('../controllers/examController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Public routes
router.get('/', asyncHandler(examController.getExams.bind(examController)));
router.get('/categories', asyncHandler(examController.getExamCategories.bind(examController)));
router.get('/:id', asyncHandler(examController.getExamById.bind(examController)));
router.get('/:examId/papers', asyncHandler(examController.getExamPapers.bind(examController)));

// Protected routes
router.post('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(examController.createExam.bind(examController)));
router.put('/:id', authenticateToken, asyncHandler(examController.updateExam.bind(examController)));
router.delete('/:id', authenticateToken, asyncHandler(examController.deleteExam.bind(examController)));

// Exam papers
router.post('/papers', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(examController.createExamPaper.bind(examController)));

// User exam profiles
router.get('/:examId/profile', authenticateToken, asyncHandler(examController.getUserExamProfile.bind(examController)));
router.put('/:examId/profile', authenticateToken, asyncHandler(examController.updateUserExamProfile.bind(examController)));

module.exports = router;