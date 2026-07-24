const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Get calendar events
router.get('/events', authenticateToken, async (req, res) => {
  try {
    // Mock calendar events
    const events = [
      {
        id: 1,
        title: 'UPSC Mock Test',
        start: new Date(),
        end: new Date(Date.now() + 2 * 60 * 60 * 1000),
        type: 'test'
      },
      {
        id: 2,
        title: 'Study Session - History',
        start: new Date(Date.now() + 24 * 60 * 60 * 1000),
        end: new Date(Date.now() + 26 * 60 * 60 * 1000),
        type: 'study'
      }
    ];
    
    res.json(events);
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

module.exports = router;