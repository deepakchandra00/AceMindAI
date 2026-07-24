const express = require('express');
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// Public routes
router.post('/register', asyncHandler(authController.register.bind(authController)));
router.post('/login', asyncHandler(authController.login.bind(authController)));

// Protected routes
router.get('/me', authenticateToken, asyncHandler(authController.getMe.bind(authController)));
router.put('/profile', authenticateToken, asyncHandler(authController.updateProfile.bind(authController)));

module.exports = router;