const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');

const router = express.Router();

// Get all users (admin only)
router.get('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, role, instituteId } = req.query;
  const offset = (page - 1) * limit;

  let whereConditions = ['u.is_active = true'];
  let queryParams = [];
  let paramIndex = 1;

  if (role) {
    whereConditions.push(`u.role = $${paramIndex}`);
    queryParams.push(role);
    paramIndex++;
  }

  if (instituteId) {
    whereConditions.push(`u.institute_id = $${paramIndex}`);
    queryParams.push(instituteId);
    paramIndex++;
  }

  const whereClause = whereConditions.join(' AND ');

  const result = await db.query(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.is_verified,
            u.created_at, i.name as institute_name
     FROM users u
     LEFT JOIN institutes i ON u.institute_id = i.id
     WHERE ${whereClause}
     ORDER BY u.created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...queryParams, limit, offset]
  );

  const countResult = await db.query(
    `SELECT COUNT(*) as total FROM users u WHERE ${whereClause}`,
    queryParams
  );

  res.json({
    users: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].total),
      pages: Math.ceil(countResult.rows[0].total / limit)
    }
  });
}));

// Get user profile
router.get('/profile', authenticateToken, asyncHandler(async (req, res) => {
  const result = await db.query(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.phone,
            u.avatar_url, u.preferences, u.created_at, i.name as institute_name,
            up.total_questions_attempted, up.correct_answers, up.accuracy_percentage,
            up.streak_days, up.last_activity_date
     FROM users u
     LEFT JOIN institutes i ON u.institute_id = i.id
     LEFT JOIN user_progress up ON u.id = up.user_id
     WHERE u.id = $1`,
    [req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'User not found' });
  }

  const user = result.rows[0];
  
  // Get recent achievements
  const achievementsResult = await db.query(
    `SELECT achievement_type, achievement_name, points_earned, earned_at
     FROM user_achievements
     WHERE user_id = $1
     ORDER BY earned_at DESC
     LIMIT 5`,
    [req.user.id]
  );

  res.json({
    user: {
      ...user,
      achievements: achievementsResult.rows
    }
  });
}));

// Update user profile
router.put('/profile', authenticateToken, asyncHandler(async (req, res) => {
  const { firstName, lastName, phone, preferences } = req.body;

  const result = await db.query(
    `UPDATE users SET
      first_name = COALESCE($1, first_name),
      last_name = COALESCE($2, last_name),
      phone = COALESCE($3, phone),
      preferences = COALESCE($4, preferences),
      updated_at = CURRENT_TIMESTAMP
     WHERE id = $5
     RETURNING id, email, first_name, last_name, phone, preferences`,
    [firstName, lastName, phone, JSON.stringify(preferences), req.user.id]
  );

  res.json({
    message: 'Profile updated successfully',
    user: result.rows[0]
  });
}));

// Get user progress
router.get('/progress', authenticateToken, asyncHandler(async (req, res) => {
  const { examCategoryId, subject } = req.query;

  let whereConditions = ['up.user_id = $1'];
  let queryParams = [req.user.id];
  let paramIndex = 2;

  if (examCategoryId) {
    whereConditions.push(`up.exam_category_id = $${paramIndex}`);
    queryParams.push(examCategoryId);
    paramIndex++;
  }

  if (subject) {
    whereConditions.push(`up.subject = $${paramIndex}`);
    queryParams.push(subject);
    paramIndex++;
  }

  const whereClause = whereConditions.join(' AND ');

  const result = await db.query(
    `SELECT up.*, ec.name as exam_category_name
     FROM user_progress up
     LEFT JOIN exam_categories ec ON up.exam_category_id = ec.id
     WHERE ${whereClause}
     ORDER BY up.updated_at DESC`,
    queryParams
  );

  // Get overall stats
  const statsResult = await db.query(
    `SELECT 
       SUM(total_questions_attempted) as total_attempted,
       SUM(correct_answers) as total_correct,
       AVG(accuracy_percentage) as avg_accuracy,
       MAX(streak_days) as max_streak
     FROM user_progress
     WHERE user_id = $1`,
    [req.user.id]
  );

  res.json({
    progress: result.rows,
    overall_stats: statsResult.rows[0]
  });
}));

// Get user achievements
router.get('/achievements', authenticateToken, asyncHandler(async (req, res) => {
  const result = await db.query(
    `SELECT achievement_type, achievement_name, description, points_earned,
            badge_url, earned_at
     FROM user_achievements
     WHERE user_id = $1
     ORDER BY earned_at DESC`,
    [req.user.id]
  );

  // Calculate total points
  const totalPointsResult = await db.query(
    'SELECT SUM(points_earned) as total_points FROM user_achievements WHERE user_id = $1',
    [req.user.id]
  );

  res.json({
    achievements: result.rows,
    total_points: parseInt(totalPointsResult.rows[0].total_points) || 0
  });
}));

// Deactivate user (admin only)
router.delete('/:id', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { id } = req.params;

  await db.query(
    'UPDATE users SET is_active = false WHERE id = $1',
    [id]
  );

  res.json({ message: 'User deactivated successfully' });
}));

module.exports = router;