const jwt = require('jsonwebtoken');
// // const prisma = require('../config/prisma');
const db = require('../config/database');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token || token === 'null' || token === 'undefined') {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user details from database
    const result = await db.query(
      'SELECT id, email, name, role FROM "User" WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    req.user = {
      id: user.id,
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    };

    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

const authorizeInstituteAccess = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { instituteId } = req.params;

  // Admin can access any institute
  if (req.user.role === 'admin') {
    return next();
  }

  // Institute users can only access their own institute
  if (req.user.role === 'institute') {
    if (req.user.institute_id !== parseInt(instituteId)) {
      return res.status(403).json({ error: 'Access denied to this institute' });
    }
    return next();
  }

  // Students can only access their institute's data
  if (req.user.role === 'student') {
    if (req.user.institute_id !== parseInt(instituteId)) {
      return res.status(403).json({ error: 'Access denied to this institute' });
    }
    return next();
  }

  return res.status(403).json({ error: 'Insufficient permissions' });
};

const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const result = await db.query(
      'SELECT id, email, name, role FROM "User" WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length > 0) {
      const user = result.rows[0];
      req.user = {
        id: user.id,
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      };
    }
  } catch (error) {
    // Ignore token errors for optional auth
    console.log('Optional auth token error:', error.message);
  }

  next();
};

module.exports = {
  authenticateToken,
  requireRole,
  authorizeInstituteAccess,
  optionalAuth
};