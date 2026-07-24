const express = require('express');
const router = express.Router();
const pdfBulkUploadController = require('../controllers/pdfBulkUploadController');
const s3Service = require('../services/s3Service');
const { authenticateToken } = require('../middleware/auth');

// Middleware to create S3 upload based on user role
const createUploadMiddleware = (req, res, next) => {
  const { role, id: userId } = req.user;
  const upload = s3Service.createS3Upload(role, userId);
  req.upload = upload.array('pdfs', 10); // Max 10 files
  req.upload(req, res, next);
};

// Category management routes
router.get('/categories', pdfBulkUploadController.getCategories);
router.post('/categories', authenticateToken, pdfBulkUploadController.checkFeatureAccess, pdfBulkUploadController.addCategory);
router.post('/subcategories', authenticateToken, pdfBulkUploadController.checkFeatureAccess, pdfBulkUploadController.addSubcategory);

// PDF bulk upload routes
router.post('/upload', 
  authenticateToken, 
  pdfBulkUploadController.checkFeatureAccess, 
  createUploadMiddleware, 
  pdfBulkUploadController.uploadPDFs
);

router.get('/upload/:uploadId/status', authenticateToken, pdfBulkUploadController.getUploadStatus);

// Admin approval routes (SUPER_ADMIN only)
router.get('/pending', authenticateToken, (req, res, next) => {
  if (req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ success: false, message: 'Super admin access required' });
  }
  next();
}, pdfBulkUploadController.getPendingUploads);

router.post('/approve/:uploadId', authenticateToken, (req, res, next) => {
  if (req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ success: false, message: 'Super admin access required' });
  }
  next();
}, pdfBulkUploadController.approveUpload);

// Test routes (approved questions only)
router.get('/questions', pdfBulkUploadController.getApprovedQuestions);
router.get('/tests', pdfBulkUploadController.getTests);
router.post('/tests/:uploadId/start', authenticateToken, pdfBulkUploadController.startTest);
router.post('/tests/:uploadId/submit', authenticateToken, pdfBulkUploadController.submitTest);
router.get('/tests/:uploadId/solutions', authenticateToken, pdfBulkUploadController.getTestWithSolutions);

module.exports = router;