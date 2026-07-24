const express = require('express');
const { authenticateToken, requireRole, authorizeInstituteAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const db = require('../config/database');

const router = express.Router();
const bcrypt = require('bcryptjs');

// Get all institutes (admin only)
router.get('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const offset = (page - 1) * limit;

  let whereConditions = [];
  let queryParams = [];
  let paramIndex = 1;

  if (status) {
    whereConditions.push(`i.status = $${paramIndex}`);
    queryParams.push(status);
    paramIndex++;
  }

  const whereClause = whereConditions.length > 0 ? whereConditions.join(' AND ') : '1=1';



  const result = await db.query(
    `SELECT i.id, i.name, i.code, i.description, i.contact_email, i.contact_phone,
            i.status, i.created_at, u.first_name || ' ' || u.last_name as admin_name,
            (SELECT COUNT(*) FROM users WHERE institute_id = i.id AND role = 'student') as student_count
     FROM institutes i
     LEFT JOIN users u ON i.admin_id = u.id
     WHERE ${whereClause}
     ORDER BY i.created_at DESC
     LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...queryParams, limit, offset]
  );

  const countResult = await db.query(
    `SELECT COUNT(*) as total FROM institutes i WHERE ${whereClause}`,
    queryParams
  );

  res.json({
    institutes: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].total),
      pages: Math.ceil(countResult.rows[0].total / limit)
    }
  });
}));

// Get institute details
router.get('/:id', authenticateToken, authorizeInstituteAccess, asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT i.*, u.first_name || ' ' || u.last_name as admin_name, u.email as admin_email
     FROM institutes i
     LEFT JOIN users u ON i.admin_id = u.id
     WHERE i.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Institute not found' });
  }

  // Get student count and recent activity
  const statsResult = await db.query(
    `SELECT 
       COUNT(CASE WHEN role = 'student' THEN 1 END) as student_count,
       COUNT(CASE WHEN role = 'institute' THEN 1 END) as teacher_count,
       COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as new_users_month
     FROM users
     WHERE institute_id = $1 AND is_active = true`,
    [id]
  );

  res.json({
    institute: {
      ...result.rows[0],
      stats: statsResult.rows[0]
    }
  });
}));

// Get detailed institute information (admin only)
router.get('/:id/details', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get institute info
  const instituteResult = await db.query(
    `SELECT i.*, u.first_name || ' ' || u.last_name as admin_name, u.email as admin_email
     FROM institutes i
     LEFT JOIN users u ON i.admin_id = u.id
     WHERE i.id = $1`,
    [id]
  );

  if (instituteResult.rows.length === 0) {
    return res.status(404).json({ error: 'Institute not found' });
  }

  // Get students
  const studentsResult = await db.query(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.created_at,
            COALESCE(ta_count.count, 0) as test_attempts
     FROM users u
     LEFT JOIN (
       SELECT user_id, COUNT(*) as count
       FROM test_attempts
       GROUP BY user_id
     ) ta_count ON u.id = ta_count.user_id
     WHERE u.institute_id = $1 AND u.role = 'student'
     ORDER BY u.created_at DESC`,
    [id]
  );

  // Get tests
  const testsResult = await db.query(
    `SELECT t.id, t.title, t.test_type, t.status, t.created_at,
            COALESCE(ta_count.count, 0) as attempt_count
     FROM tests t
     LEFT JOIN (
       SELECT test_id, COUNT(*) as count
       FROM test_attempts
       GROUP BY test_id
     ) ta_count ON t.id = ta_count.test_id
     WHERE t.institute_id = $1
     ORDER BY t.created_at DESC
     LIMIT 50`,
    [id]
  );

  // Get documents (if table exists)
  let documentsResult = { rows: [] };
  try {
    documentsResult = await db.query(
      `SELECT id, original_filename, status, created_at,
              COALESCE(chunks_count, 0) as chunks_count
       FROM documents
       WHERE institute_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [id]
    );
  } catch (error) {
    // Documents table might not exist
    console.log('Documents table not found, skipping...');
  }

  // Get AI stats (if table exists)
  let aiStatsResult = { rows: [{ total_jobs: 0, total_questions_generated: 0, total_tokens_used: 0 }] };
  try {
    aiStatsResult = await db.query(
      `SELECT 
         COUNT(*) as total_jobs,
         COALESCE(SUM(questions_generated), 0) as total_questions_generated,
         COALESCE(SUM(tokens_used), 0) as total_tokens_used
       FROM ai_generation_jobs
       WHERE institute_id = $1`,
      [id]
    );
  } catch (error) {
    // AI stats table might not exist
    console.log('AI stats table not found, using defaults...');
  }

  res.json({
    institute: instituteResult.rows[0],
    students: studentsResult.rows,
    tests: testsResult.rows,
    documents: documentsResult.rows,
    aiStats: aiStatsResult.rows[0]
  });
}));

// Create institute (admin only)
router.post('/', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { 
    name, 
    contactEmail, 
    contactPhone, 
    description, 
    adminEmail, 
    adminFirstName, 
    adminLastName, 
    adminPassword,
    seatsPurchased = 10 
  } = req.body;

  if (!name || !contactEmail) {
    return res.status(400).json({ error: 'Name and contact email are required' });
  }

  const client = await db.connect();
  
  try {
    await client.query('BEGIN');

    // Generate unique code
    const code = name.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 10) + Date.now().toString().slice(-4);
    
    // Create institute
    const instituteResult = await client.query(
      `INSERT INTO institutes (name, code, description, contact_email, contact_phone, seats_purchased, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'approved')
       RETURNING id, name, code, status`,
      [name, code, description, contactEmail, contactPhone, seatsPurchased]
    );

    const institute = instituteResult.rows[0];
    let admin = null;

    // Create admin user if details provided
    if (adminEmail && adminFirstName && adminLastName) {
      const bcrypt = require('bcryptjs');
      const tempPassword = adminPassword || Math.random().toString(36).slice(-8);
      const passwordHash = await bcrypt.hash(tempPassword, 12);

      const adminResult = await client.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_active)
         VALUES ($1, $2, $3, $4, 'institute', $5, true)
         RETURNING id, email, first_name, last_name`,
        [adminEmail, passwordHash, adminFirstName, adminLastName, institute.id]
      );

      admin = {
        ...adminResult.rows[0],
        tempPassword: adminPassword ? null : tempPassword
      };

      // Update institute with admin_id
      await client.query(
        'UPDATE institutes SET admin_id = $1 WHERE id = $2',
        [admin.id, institute.id]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Institute created successfully',
      institute,
      admin
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));

// Update institute
router.put('/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, contactEmail, contactPhone, address, settings } = req.body;

  // Check permissions
  if (req.user.role === 'institute' && req.user.institute_id !== parseInt(id)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const result = await db.query(
    `UPDATE institutes SET
      name = COALESCE($1, name),
      description = COALESCE($2, description),
      contact_email = COALESCE($3, contact_email),
      contact_phone = COALESCE($4, contact_phone),
      address = COALESCE($5, address),
      settings = COALESCE($6, settings),
      updated_at = CURRENT_TIMESTAMP
     WHERE id = $7 AND is_active = true
     RETURNING id, name, description, contact_email`,
    [name, description, contactEmail, contactPhone, address, JSON.stringify(settings), id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Institute not found' });
  }

  res.json({
    message: 'Institute updated successfully',
    institute: result.rows[0]
  });
}));

// Approve/reject institute (admin only)
router.patch('/:id/approval', authenticateToken, requireRole(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isApproved } = req.body;

  const result = await db.query(
    'UPDATE institutes SET is_approved = $1 WHERE id = $2 RETURNING id, name, is_approved',
    [isApproved, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Institute not found' });
  }

  res.json({
    message: `Institute ${isApproved ? 'approved' : 'rejected'} successfully`,
    institute: result.rows[0]
  });
}));

// Get institute students
router.get('/:id/students', authenticateToken, authorizeInstituteAccess, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  const result = await db.query(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.is_verified,
            u.created_at, up.total_questions_attempted, up.accuracy_percentage,
            up.streak_days, up.last_activity_date
     FROM users u
     LEFT JOIN user_progress up ON u.id = up.user_id
     WHERE u.institute_id = $1 AND u.role = 'student' AND u.is_active = true
     ORDER BY u.created_at DESC
     LIMIT $2 OFFSET $3`,
    [id, limit, offset]
  );

  const countResult = await db.query(
    'SELECT COUNT(*) as total FROM users WHERE institute_id = $1 AND role = $2 AND is_active = true',
    [id, 'student']
  );

  res.json({
    students: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countResult.rows[0].total),
      pages: Math.ceil(countResult.rows[0].total / limit)
    }
  });
}));

// Add student to institute
router.post('/:id/students', authenticateToken, authorizeInstituteAccess, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { email, firstName, lastName, phone } = req.body;

  if (!email || !firstName) {
    return res.status(400).json({ error: 'Email and first name are required' });
  }

  // Check if user already exists
  const existingUser = await db.query(
    'SELECT id, institute_id FROM users WHERE email = $1',
    [email]
  );

  if (existingUser.rows.length > 0) {
    const user = existingUser.rows[0];
    if (user.institute_id) {
      return res.status(409).json({ error: 'User already belongs to an institute' });
    }

    // Update existing user to add to institute
    await db.query(
      'UPDATE users SET institute_id = $1 WHERE id = $2',
      [id, user.id]
    );

    return res.json({ message: 'User added to institute successfully' });
  }

  // Create new user with temporary password
  const bcrypt = require('bcryptjs');
  const tempPassword = Math.random().toString(36).slice(-8);
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  const result = await db.query(
    `INSERT INTO users (email, password_hash, first_name, last_name, phone, role, institute_id)
     VALUES ($1, $2, $3, $4, $5, 'student', $6)
     RETURNING id, email, first_name, last_name`,
    [email, passwordHash, firstName, lastName, phone, id]
  );

  // TODO: Send email with temporary password

  res.status(201).json({
    message: 'Student added successfully',
    student: result.rows[0],
    temporaryPassword: tempPassword // Remove this in production
  });
}));

// Remove student from institute
router.delete('/:id/students/:studentId', authenticateToken, authorizeInstituteAccess, asyncHandler(async (req, res) => {
  const { id, studentId } = req.params;

  // Verify student belongs to this institute
  const student = await db.query(
    'SELECT id FROM users WHERE id = $1 AND institute_id = $2 AND role = $3',
    [studentId, id, 'student']
  );

  if (student.rows.length === 0) {
    return res.status(404).json({ error: 'Student not found in this institute' });
  }

  await db.query(
    'UPDATE users SET institute_id = NULL WHERE id = $1',
    [studentId]
  );

  res.json({ message: 'Student removed from institute successfully' });
}));

// Get institute analytics
router.get('/:id/analytics', authenticateToken, authorizeInstituteAccess, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { period = '30' } = req.query; // days

  // Student activity stats
  const activityResult = await db.query(
    `SELECT 
       COUNT(DISTINCT u.id) as total_students,
       COUNT(DISTINCT CASE WHEN up.last_activity_date >= CURRENT_DATE - INTERVAL '7 days' THEN u.id END) as active_week,
       COUNT(DISTINCT CASE WHEN up.last_activity_date >= CURRENT_DATE - INTERVAL '30 days' THEN u.id END) as active_month,
       AVG(up.accuracy_percentage) as avg_accuracy,
       SUM(up.total_questions_attempted) as total_questions_attempted
     FROM users u
     LEFT JOIN user_progress up ON u.id = up.user_id
     WHERE u.institute_id = $1 AND u.role = 'student' AND u.is_active = true`,
    [id]
  );

  // Test performance
  const testResult = await db.query(
    `SELECT 
       COUNT(*) as total_tests,
       AVG(ta.percentage) as avg_score,
       COUNT(DISTINCT ta.user_id) as students_participated
     FROM tests t
     JOIN test_attempts ta ON t.id = ta.test_id
     JOIN users u ON ta.user_id = u.id
     WHERE t.institute_id = $1 AND ta.created_at >= CURRENT_DATE - INTERVAL '${period} days'`,
    [id]
  );

  // Subject-wise performance
  const subjectResult = await db.query(
    `SELECT 
       up.subject,
       COUNT(DISTINCT up.user_id) as students,
       AVG(up.accuracy_percentage) as avg_accuracy,
       SUM(up.total_questions_attempted) as total_questions
     FROM user_progress up
     JOIN users u ON up.user_id = u.id
     WHERE u.institute_id = $1 AND u.role = 'student'
     GROUP BY up.subject
     ORDER BY avg_accuracy DESC`,
    [id]
  );

  res.json({
    activity: activityResult.rows[0],
    test_performance: testResult.rows[0],
    subject_performance: subjectResult.rows
  });
}));

module.exports = router;