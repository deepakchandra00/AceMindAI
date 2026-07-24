const db = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validateInstitute, validateBatch, validateStudentImport } = require('../utils/validation');

class InstituteController {
  // Create institute (pending approval)
  async createInstitute(req, res) {
    try {
      const { error } = validateInstitute(req.body);
      if (error) return res.status(400).json({ error: error.details[0].message });

      const { name, contactEmail, contactPhone, description, adminEmail, adminName } = req.body;
      
      // Generate unique code
      const code = name.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 10) + Date.now().toString().slice(-4);
      
      const result = await db.query(`
        INSERT INTO institutes (name, code, description, contact_email, contact_phone, status)
        VALUES ($1, $2, $3, $4, $5, 'pending')
        RETURNING id, name, code, status
      `, [name, code, description, contactEmail, contactPhone]);

      res.status(201).json({
        success: true,
        institute: result.rows[0],
        message: 'Institute registration submitted for approval'
      });
    } catch (error) {
      console.error('Create institute error:', error);
      res.status(500).json({ error: 'Failed to create institute' });
    }
  }

  // Admin: List pending institutes
  async getPendingInstitutes(req, res) {
    try {
      const result = await db.query(`
        SELECT id, name, code, contact_email, contact_phone, description, created_at
        FROM institutes 
        WHERE status = 'pending'
        ORDER BY created_at DESC
      `);

      res.json({ institutes: result.rows });
    } catch (error) {
      console.error('Get pending institutes error:', error);
      res.status(500).json({ error: 'Failed to fetch institutes' });
    }
  }

  // Admin: Approve institute
  async approveInstitute(req, res) {
    try {
      const { id } = req.params;
      
      const result = await db.query(`
        UPDATE institutes 
        SET status = 'approved', seats_purchased = 10
        WHERE id = $1 AND status = 'pending'
        RETURNING *
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Institute not found or already processed' });
      }

      // TODO: Send approval email
      
      res.json({
        success: true,
        institute: result.rows[0],
        message: 'Institute approved successfully'
      });
    } catch (error) {
      console.error('Approve institute error:', error);
      res.status(500).json({ error: 'Failed to approve institute' });
    }
  }

  // Get institute dashboard data
  async getDashboard(req, res) {
    try {
      const { instituteId } = req.params;
      
      const [studentsResult, testsResult, seatsResult] = await Promise.all([
        db.query('SELECT COUNT(*) as count FROM institute_members WHERE institute_id = $1 AND role = $2', [instituteId, 'student']),
        db.query('SELECT COUNT(*) as count FROM tests WHERE institute_id = $1 AND created_at::date = CURRENT_DATE', [instituteId]),
        db.query('SELECT seats_purchased, seats_used FROM institutes WHERE id = $1', [instituteId])
      ]);

      const dashboard = {
        activeStudents: parseInt(studentsResult.rows[0]?.count || 0),
        testsToday: parseInt(testsResult.rows[0]?.count || 0),
        seatsAvailable: (seatsResult.rows[0]?.seats_purchased || 0) - (seatsResult.rows[0]?.seats_used || 0),
        seatsTotal: seatsResult.rows[0]?.seats_purchased || 0
      };

      res.json({ dashboard });
    } catch (error) {
      console.error('Get dashboard error:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard data' });
    }
  }

  // List institute students
  async getStudents(req, res) {
    try {
      const { instituteId } = req.params;
      const { q, status = 'active' } = req.query;
      
      let query = `
        SELECT u.id, u.first_name, u.last_name, u.email, u.phone,
               im.roll_number, im.status, im.joined_at
        FROM users u
        JOIN institute_members im ON u.id = im.user_id
        WHERE im.institute_id = $1 AND im.role = 'student'
      `;
      const params = [instituteId];
      let paramCount = 1;

      if (status) {
        query += ` AND im.status = $${++paramCount}`;
        params.push(status);
      }

      if (q) {
        query += ` AND (u.first_name ILIKE $${++paramCount} OR u.last_name ILIKE $${++paramCount} OR u.email ILIKE $${++paramCount})`;
        params.push(`%${q}%`, `%${q}%`, `%${q}%`);
      }

      query += ' ORDER BY im.joined_at DESC';

      const result = await db.query(query, params);
      res.json({ students: result.rows });
    } catch (error) {
      console.error('Get students error:', error);
      res.status(500).json({ error: 'Failed to fetch students' });
    }
  }

  // Add single student
  async addStudent(req, res) {
    try {
      const { instituteId } = req.params;
      const { firstName, lastName, email, phone, rollNumber, batchId } = req.body;

      // Check seat availability
      const seatsCheck = await db.query(
        'SELECT seats_purchased, seats_used FROM institutes WHERE id = $1',
        [instituteId]
      );
      
      if (seatsCheck.rows[0].seats_used >= seatsCheck.rows[0].seats_purchased) {
        return res.status(400).json({ error: 'No available seats. Please purchase more seats.' });
      }

      // Create user account
      const tempPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      const userResult = await db.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, phone, role, institute_id)
        VALUES ($1, $2, $3, $4, $5, 'student', $6)
        RETURNING id
      `, [email, hashedPassword, firstName, lastName, phone, instituteId]);

      // Add to institute members
      await db.query(`
        INSERT INTO institute_members (institute_id, user_id, role, roll_number)
        VALUES ($1, $2, 'student', $3)
      `, [instituteId, userResult.rows[0].id, rollNumber]);

      // TODO: Send welcome email with temp password

      res.status(201).json({
        success: true,
        message: 'Student added successfully',
        tempPassword // Remove in production, send via email
      });
    } catch (error) {
      console.error('Add student error:', error);
      if (error.code === '23505') {
        return res.status(400).json({ error: 'Email already exists' });
      }
      res.status(500).json({ error: 'Failed to add student' });
    }
  }

  // CSV import dry run
  async importStudentsDryRun(req, res) {
    try {
      const { instituteId } = req.params;
      const { students } = req.body; // Array of student objects

      const { error } = validateStudentImport({ students });
      if (error) return res.status(400).json({ error: error.details[0].message });

      const errors = [];
      const warnings = [];
      let validCount = 0;

      // Check seat availability
      const seatsCheck = await db.query(
        'SELECT seats_purchased, seats_used FROM institutes WHERE id = $1',
        [instituteId]
      );
      const availableSeats = seatsCheck.rows[0].seats_purchased - seatsCheck.rows[0].seats_used;

      if (students.length > availableSeats) {
        warnings.push(`Only ${availableSeats} seats available, but trying to import ${students.length} students`);
      }

      // Validate each student
      for (let i = 0; i < students.length; i++) {
        const student = students[i];
        const rowErrors = [];

        if (!student.email || !/\S+@\S+\.\S+/.test(student.email)) {
          rowErrors.push('Invalid email');
        }

        if (!student.firstName || student.firstName.trim().length < 2) {
          rowErrors.push('First name required (min 2 chars)');
        }

        // Check for duplicate email
        const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [student.email]);
        if (existingUser.rows.length > 0) {
          rowErrors.push('Email already exists');
        }

        if (rowErrors.length > 0) {
          errors.push({ row: i + 1, errors: rowErrors, data: student });
        } else {
          validCount++;
        }
      }

      res.json({
        summary: {
          totalRows: students.length,
          validRows: validCount,
          errorRows: errors.length,
          availableSeats
        },
        errors,
        warnings
      });
    } catch (error) {
      console.error('Import dry run error:', error);
      res.status(500).json({ error: 'Failed to process import' });
    }
  }

  // Confirm CSV import
  async importStudentsConfirm(req, res) {
    try {
      const { instituteId } = req.params;
      const { students } = req.body;

      const results = { success: 0, failed: 0, errors: [] };

      for (const student of students) {
        try {
          const tempPassword = Math.random().toString(36).slice(-8);
          const hashedPassword = await bcrypt.hash(tempPassword, 10);

          const userResult = await db.query(`
            INSERT INTO users (email, password_hash, first_name, last_name, phone, role, institute_id)
            VALUES ($1, $2, $3, $4, $5, 'student', $6)
            RETURNING id
          `, [student.email, hashedPassword, student.firstName, student.lastName, student.phone, instituteId]);

          await db.query(`
            INSERT INTO institute_members (institute_id, user_id, role, roll_number)
            VALUES ($1, $2, 'student', $3)
          `, [instituteId, userResult.rows[0].id, student.rollNumber]);

          results.success++;
        } catch (error) {
          results.failed++;
          results.errors.push({ email: student.email, error: error.message });
        }
      }

      res.json({
        success: true,
        results,
        message: `Import completed: ${results.success} successful, ${results.failed} failed`
      });
    } catch (error) {
      console.error('Import confirm error:', error);
      res.status(500).json({ error: 'Failed to import students' });
    }
  }
}

module.exports = new InstituteController();