const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireRole(['ADMIN', 'SUPER_ADMIN']));

// Basic admin routes
router.get('/dashboard/stats', (req, res) => res.json({message: 'Admin dashboard'}));
router.get('/users', (req, res) => res.json({users: []}));
router.get('/analytics', (req, res) => res.json({analytics: {}}));

module.exports = router;