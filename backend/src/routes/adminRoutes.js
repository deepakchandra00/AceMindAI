const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireRole(['ADMIN', 'SUPER_ADMIN']));

// Dashboard
router.get('/dashboard/stats', asyncHandler(adminController.getDashboardStats.bind(adminController)));
router.get('/analytics', asyncHandler(adminController.getAnalytics.bind(adminController)));

// User management
router.get('/users', asyncHandler(adminController.getUsers.bind(adminController)));
router.post('/users', asyncHandler(adminController.createUser.bind(adminController)));
router.put('/users/:id', asyncHandler(adminController.updateUser.bind(adminController)));
router.delete('/users/:id', asyncHandler(adminController.deleteUser.bind(adminController)));

// System settings
router.get('/settings', asyncHandler(adminController.getSystemSettings.bind(adminController)));
router.put('/settings', asyncHandler(adminController.updateSystemSetting.bind(adminController)));

// Content moderation
router.get('/content-flags', asyncHandler(adminController.getContentFlags.bind(adminController)));
router.put('/content-flags/:id/resolve', asyncHandler(adminController.resolveContentFlag.bind(adminController)));

// Bulk operations
router.post('/questions/bulk-import', asyncHandler(adminController.bulkImportQuestions.bind(adminController)));
router.get('/export', asyncHandler(adminController.exportData.bind(adminController)));

module.exports = router;