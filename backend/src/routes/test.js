
const express = require('express');
const router = express.Router();

// Simple test endpoint for frontend
router.get('/ping', (req, res) => {
  res.json({ 
    message: 'API is working', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV 
  });
});

// Get exam categories for frontend
router.get('/exam-categories', (req, res) => {
  res.json({
    categories: [
      { id: 1, name: 'UPSC Civil Services', code: 'UPSC' },
      { id: 2, name: 'SSC Combined Graduate Level', code: 'SSC_CGL' },
      { id: 3, name: 'Banking Exams', code: 'BANKING' },
      { id: 4, name: 'Railway Recruitment', code: 'RAILWAY' },
      { id: 5, name: 'State PSC', code: 'STATE_PSC' }
    ]
  });
});

module.exports = router;
