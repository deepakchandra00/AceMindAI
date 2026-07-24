const express = require('express');
const router = express.Router();
const superAdminController = require('../controllers/superAdminController');
const { authenticateToken } = require('../middleware/auth');

// Middleware to check super admin role
const requireSuperAdmin = (req, res, next) => {
  if (req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ error: 'Super admin access required' });
  }
  next();
};

// Dashboard
router.get('/dashboard', authenticateToken, requireSuperAdmin, superAdminController.getDashboard);

// Institute management
router.get('/institutes', authenticateToken, requireSuperAdmin, superAdminController.getAllInstitutes);
router.get('/institutes/:id', authenticateToken, requireSuperAdmin, superAdminController.getInstituteDetails);
router.post('/institutes', authenticateToken, requireSuperAdmin, superAdminController.createInstitute);
router.put('/institutes/:id', authenticateToken, requireSuperAdmin, superAdminController.updateInstitute);
router.post('/institutes/:instituteId/students', authenticateToken, requireSuperAdmin, superAdminController.addStudentToInstitute);

// Feature access management
router.post('/feature-access', authenticateToken, requireSuperAdmin, superAdminController.manageFeatureAccess);
router.get('/feature-access', authenticateToken, requireSuperAdmin, superAdminController.getFeatureAccess);

module.exports = router;