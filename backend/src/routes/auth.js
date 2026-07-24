const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  firstName: Joi.string().min(2).required(),
  lastName: Joi.string().min(2),
  phone: Joi.string().pattern(/^[0-9]{10}$/),
  role: Joi.string().valid('student', 'institute').default('student'),
  instituteCode: Joi.string().when('role', {
    is: 'student',
    then: Joi.optional(),
    otherwise: Joi.forbidden()
  })
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// Register
router.post('/register', asyncHandler(async (req, res) => {
  const { error, value } = registerSchema.validate(req.body);
  if (error) throw error;

  const { email, password, firstName, lastName, phone, role, instituteCode } = value;

  // Check if user exists
  const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingUser.rows.length > 0) {
    return res.status(409).json({ error: 'User already exists' });
  }

  let instituteId = null;
  
  // If registering as student with institute code
  if (role === 'student' && instituteCode) {
    const institute = await db.query(
      'SELECT id FROM institutes WHERE code = $1 AND is_approved = true AND is_active = true',
      [instituteCode]
    );
    
    if (institute.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or inactive institute code' });
    }
    
    instituteId = institute.rows[0].id;
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user
  const result = await db.query(
    `INSERT INTO users (email, password_hash, first_name, last_name, phone, role, institute_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, email, first_name, last_name, role`,
    [email, passwordHash, firstName, lastName, phone, role, instituteId]
  );

  const user = result.rows[0];

  // Generate JWT
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );

  res.status(201).json({
    message: 'User registered successfully',
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role
    },
    token
  });
}));

// Login
router.post('/login', async (req, res) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { email, password } = value;

    // Find user with retry logic
    let result;
    let retries = 3;
    
    while (retries > 0) {
      try {
        result = await db.query(
          `SELECT id, email, "passwordHash", name, role
           FROM "User"
           WHERE email = $1`,
          [email]
        );
        break;
      } catch (dbError) {
        retries--;
        if (retries === 0) throw dbError;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
router.get('/me', authenticateToken, asyncHandler(async (req, res) => {
  const result = await db.query(
    `SELECT id, email, name, role
     FROM "User"
     WHERE id = $1`,
    [req.user.id]
  );

  const user = result.rows[0];

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  });
}));

module.exports = router;