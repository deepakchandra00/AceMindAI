const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const { authenticateToken } = require('../middleware/auth');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Get user analytics
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Mock analytics data for now
    const analytics = {
      total_questions_attempted: 1247,
      accuracy_percentage: 78.5,
      streak_days: 12,
      rank: 156,
      subject_analytics: [
        { subject: 'History', total_questions: 245, accuracy_percentage: 82 },
        { subject: 'Geography', total_questions: 189, accuracy_percentage: 75 },
        { subject: 'Polity', total_questions: 156, accuracy_percentage: 88 }
      ],
      weak_areas: ['Ancient History', 'Physical Geography', 'Constitutional Law'],
      recent_tests: [
        {
          id: 1,
          title: 'UPSC Mock Test 1',
          percentage: 78,
          correct_answers: 78,
          total_questions: 100,
          submitted_at: new Date()
        }
      ]
    };

    res.json(analytics);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;