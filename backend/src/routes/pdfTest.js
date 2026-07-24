const express = require('express');
const router = express.Router();
const pdfTestController = require('../controllers/pdfTestController');
const { authenticateToken } = require('../middleware/auth');

// Category management routes
router.get('/categories', pdfTestController.getCategories);
router.post('/categories', authenticateToken, pdfTestController.addCategory);
router.post('/subcategories', authenticateToken, pdfTestController.addSubcategory);

// PDF upload and processing
router.post('/upload', authenticateToken, pdfTestController.upload, pdfTestController.uploadPDF);
router.get('/upload/:uploadId/status', authenticateToken, pdfTestController.getUploadStatus);

// Test management
router.get('/tests', pdfTestController.getTests);
router.post('/tests/:testId/start', authenticateToken, pdfTestController.startTest);
router.post('/tests/:testId/submit/:attemptId', authenticateToken, pdfTestController.submitTest);
router.get('/tests/:testId/solutions', authenticateToken, pdfTestController.getTestWithSolutions);

module.exports = router;