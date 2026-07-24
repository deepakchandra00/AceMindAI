const express = require('express');
const router = express.Router();
const testBuilderController = require('../controllers/testBuilderController');
const { authenticateToken, authorizeInstituteAccess, requireRole } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// AI test generation routes
router.get('/institutes/:instituteId/ai-sources', 
  authorizeInstituteAccess, 
  testBuilderController.getAISources
);

router.post('/institutes/:instituteId/generate-ai-test', 
  authorizeInstituteAccess, 
  testBuilderController.generateAITest
);

// Test editing routes
router.get('/tests/:testId/edit', 
  requireRole('admin', 'institute'), 
  testBuilderController.getTestForEdit
);

router.patch('/questions/:questionId', 
  requireRole('admin', 'institute'), 
  testBuilderController.updateTestQuestion
);

router.post('/tests/:testId/reorder', 
  requireRole('admin', 'institute'), 
  testBuilderController.reorderQuestions
);

router.post('/tests/:testId/publish', 
  requireRole('admin', 'institute'), 
  testBuilderController.publishTest
);

module.exports = router;