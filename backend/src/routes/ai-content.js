const express = require('express');
const multer = require('multer');
const router = express.Router();
const aiContentController = require('../controllers/aiContentControllerSimple');
const { authenticateToken, authorizeInstituteAccess, requireRole } = require('../middleware/auth');

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Max 10 files at once
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

// All routes require authentication
router.use(authenticateToken);

// Document management routes
router.post('/institutes/:instituteId/documents', 
  authorizeInstituteAccess, 
  upload.array('documents', 10), 
  aiContentController.uploadDocuments
);

router.get('/institutes/:instituteId/documents', 
  authorizeInstituteAccess, 
  aiContentController.getDocuments
);

router.get('/documents/:documentId/preview', 
  authenticateToken,
  aiContentController.getDocumentPreview
);

// AI generation routes
router.post('/institutes/:instituteId/ai/generate', 
  authorizeInstituteAccess, 
  aiContentController.generateQuestions
);

router.get('/ai/jobs/:jobId', 
  authenticateToken,
  aiContentController.getJobStatus
);

// Suggested questions management
router.get('/institutes/:instituteId/suggested-questions', 
  authorizeInstituteAccess, 
  aiContentController.getSuggestedQuestions
);

router.patch('/suggested-questions/:questionId', 
  requireRole('admin', 'institute'), 
  aiContentController.editSuggestedQuestion
);

router.patch('/suggested-questions/:questionId/status', 
  requireRole('admin', 'institute'), 
  aiContentController.updateQuestionStatus
);

module.exports = router;