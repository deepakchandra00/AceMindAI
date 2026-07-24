const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');

const router = express.Router();

// Get user notifications
router.get('/', authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, isRead } = req.query;
  const offset = (page - 1) * limit;
  const userId = req.user.id;

  let whereClause = 'WHERE user_id = $1';
  let queryParams = [userId];

  if (isRead !== undefined) {
    whereClause += ' AND is_read = $2';
    queryParams.push(isRead === 'true');
  }

  const result = await db.query(`
    SELECT * FROM notifications 
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}
  `, [...queryParams, limit, offset]);

  const countResult = await db.query(`
    SELECT COUNT(*) as total FROM notifications ${whereClause}
  `, queryParams);

  res.json({
    notifications: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].total),
      pages: Math.ceil(countResult.rows[0].total / limit)
    }
  });
}));

// Mark notification as read
router.patch('/:id/read', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const result = await db.query(`
    UPDATE notifications SET is_read = true 
    WHERE id = $1 AND user_id = $2
    RETURNING id
  `, [id, userId]);

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  res.json({ message: 'Notification marked as read' });
}));

// Mark all notifications as read
router.patch('/mark-all-read', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;

  await db.query(`
    UPDATE notifications SET is_read = true 
    WHERE user_id = $1 AND is_read = false
  `, [userId]);

  res.json({ message: 'All notifications marked as read' });
}));

// Get notification preferences
router.get('/preferences', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await db.query(`
    SELECT * FROM notification_preferences WHERE user_id = $1
  `, [userId]);

  if (result.rows.length === 0) {
    // Create default preferences
    const defaultPrefs = await db.query(`
      INSERT INTO notification_preferences (user_id)
      VALUES ($1)
      RETURNING *
    `, [userId]);
    
    res.json({ preferences: defaultPrefs.rows[0] });
  } else {
    res.json({ preferences: result.rows[0] });
  }
}));

// Update notification preferences
router.put('/preferences', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const {
    emailNotifications,
    pushNotifications,
    dailyContent,
    testReminders,
    performanceUpdates,
    leaderboardUpdates
  } = req.body;

  const result = await db.query(`
    INSERT INTO notification_preferences (
      user_id, email_notifications, push_notifications, daily_content,
      test_reminders, performance_updates, leaderboard_updates
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (user_id) DO UPDATE SET
      email_notifications = $2,
      push_notifications = $3,
      daily_content = $4,
      test_reminders = $5,
      performance_updates = $6,
      leaderboard_updates = $7,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `, [userId, emailNotifications, pushNotifications, dailyContent, testReminders, performanceUpdates, leaderboardUpdates]);

  res.json({ preferences: result.rows[0] });
}));

// Register push token
router.post('/push-token', authenticateToken, asyncHandler(async (req, res) => {
  const { token, platform } = req.body;
  const userId = req.user.id;

  if (!token || !platform) {
    return res.status(400).json({ error: 'Token and platform are required' });
  }

  await db.query(`
    INSERT INTO push_tokens (user_id, token, platform)
    VALUES ($1, $2, $3)
    ON CONFLICT (user_id, token) DO UPDATE SET
      platform = $3,
      is_active = true,
      updated_at = CURRENT_TIMESTAMP
  `, [userId, token, platform]);

  res.json({ message: 'Push token registered successfully' });
}));

// Send notification (admin/system use)
router.post('/send', authenticateToken, requireRole('admin', 'institute'), asyncHandler(async (req, res) => {
  const { userIds, title, message, type, data } = req.body;

  if (!userIds || !title || !message) {
    return res.status(400).json({ error: 'User IDs, title, and message are required' });
  }

  const notifications = [];
  
  for (const userId of userIds) {
    const result = await db.query(`
      INSERT INTO notifications (user_id, title, message, type, data)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `, [userId, title, message, type || 'general', JSON.stringify(data || {})]);
    
    notifications.push(result.rows[0].id);
  }

  // Send push notifications if enabled
  await sendPushNotifications(userIds, title, message, data);

  res.json({
    message: 'Notifications sent successfully',
    notificationIds: notifications
  });
}));

// Get leaderboard
router.get('/leaderboard', authenticateToken, asyncHandler(async (req, res) => {
  const { category = 'daily_quiz', period = 'weekly' } = req.query;
  const userId = req.user.id;

  let dateFilter = '';
  if (period === 'daily') {
    dateFilter = 'AND period_start = CURRENT_DATE';
  } else if (period === 'weekly') {
    dateFilter = 'AND period_start >= CURRENT_DATE - INTERVAL \'7 days\'';
  } else if (period === 'monthly') {
    dateFilter = 'AND period_start >= CURRENT_DATE - INTERVAL \'30 days\'';
  }

  const result = await db.query(`
    SELECT 
      l.user_id,
      u.first_name || ' ' || u.last_name as user_name,
      SUM(l.score) as total_score,
      ROW_NUMBER() OVER (ORDER BY SUM(l.score) DESC) as rank
    FROM leaderboards l
    JOIN users u ON l.user_id = u.id
    WHERE l.category = $1 ${dateFilter}
    GROUP BY l.user_id, u.first_name, u.last_name
    ORDER BY total_score DESC
    LIMIT 50
  `, [category]);

  // Get current user's rank
  const userRank = await db.query(`
    SELECT 
      SUM(score) as total_score,
      (SELECT COUNT(*) + 1 FROM (
        SELECT user_id, SUM(score) as user_total
        FROM leaderboards 
        WHERE category = $1 ${dateFilter}
        GROUP BY user_id
        HAVING SUM(score) > (
          SELECT COALESCE(SUM(score), 0)
          FROM leaderboards 
          WHERE category = $1 AND user_id = $2 ${dateFilter}
        )
      ) ranked) as rank
    FROM leaderboards
    WHERE category = $1 AND user_id = $2 ${dateFilter}
  `, [category, userId]);

  res.json({
    leaderboard: result.rows,
    userRank: userRank.rows[0] || { total_score: 0, rank: null }
  });
}));

// Get user badges
router.get('/badges', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await db.query(`
    SELECT * FROM user_badges 
    WHERE user_id = $1
    ORDER BY earned_at DESC
  `, [userId]);

  res.json({ badges: result.rows });
}));

// Get AI recommendations
router.get('/recommendations', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await db.query(`
    SELECT * FROM ai_recommendations 
    WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
    ORDER BY priority ASC, created_at DESC
    LIMIT 10
  `, [userId]);

  res.json({ recommendations: result.rows });
}));

// Mark recommendation as read
router.patch('/recommendations/:id/read', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  await db.query(`
    UPDATE ai_recommendations SET is_read = true 
    WHERE id = $1 AND user_id = $2
  `, [id, userId]);

  res.json({ message: 'Recommendation marked as read' });
}));

// Helper function to send push notifications
async function sendPushNotifications(userIds, title, message, data) {
  try {
    const tokens = await db.query(`
      SELECT token, platform FROM push_tokens 
      WHERE user_id = ANY($1) AND is_active = true
    `, [userIds]);

    // Here you would integrate with Firebase FCM, Apple Push Notifications, etc.
    // For now, just log the notification
    console.log('Push notification sent:', {
      title,
      message,
      tokens: tokens.rows.length,
      data
    });

  } catch (error) {
    console.error('Error sending push notifications:', error);
  }
}

module.exports = router;