const express = require('express');
const router = express.Router();
const instituteController = require('../controllers/instituteController');
const batchController = require('../controllers/batchController');
const { authenticateToken, requireRole, authorizeInstituteAccess } = require('../middleware/auth');

// Public routes
router.post('/', instituteController.createInstitute);

// Super admin routes for all institutes
router.get('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), require('../controllers/superAdminController').getAllInstitutes);
router.post('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), require('../controllers/superAdminController').createInstitute);
router.get('/:id/details', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), require('../controllers/superAdminController').getInstituteDetails);
router.patch('/:id', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), require('../controllers/superAdminController').updateInstitute);
router.post('/:instituteId/students', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), require('../controllers/superAdminController').addStudentToInstitute);

// Admin routes
router.get('/pending', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), instituteController.getPendingInstitutes);
router.post('/:id/approve', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), instituteController.approveInstitute);

// Institute admin/teacher routes
router.get('/:instituteId/dashboard', authenticateToken, authorizeInstituteAccess, instituteController.getDashboard);
router.get('/:instituteId/students', authenticateToken, authorizeInstituteAccess, instituteController.getStudents);
router.post('/:instituteId/students', authenticateToken, authorizeInstituteAccess, instituteController.addStudent);
router.post('/:instituteId/students/import/dry-run', authenticateToken, authorizeInstituteAccess, instituteController.importStudentsDryRun);
router.post('/:instituteId/students/import/confirm', authenticateToken, authorizeInstituteAccess, instituteController.importStudentsConfirm);

// Batch routes
router.get('/:instituteId/batches', authenticateToken, authorizeInstituteAccess, batchController.getBatches);
router.post('/:instituteId/batches', authenticateToken, authorizeInstituteAccess, batchController.createBatch);
router.patch('/batches/:batchId', authenticateToken, requireRole('admin', 'institute'), batchController.updateBatch);
router.post('/batches/:batchId/assign-students', authenticateToken, requireRole('admin', 'institute'), batchController.assignStudents);
router.get('/batches/:batchId/students', authenticateToken, requireRole('admin', 'institute'), batchController.getBatchStudents);

module.exports = router;