const db = require('../config/database');
const bcrypt = require('bcryptjs');

class SuperAdminController {
  // Get all institutes for super admin
  async getAllInstitutes(req, res) {
    try {
      const { status, page = 1, limit = 20 } = req.query;

      let query = `
        SELECT i.*, 
               COUNT(DISTINCT im.user_id) FILTER (WHERE im.role = 'student') as student_count,
               COUNT(DISTINCT t.id) as test_count,
               COUNT(DISTINCT d.id) as document_count,
               u.first_name || ' ' || u.last_name as admin_name
        FROM institutes i
        LEFT JOIN institute_members im ON i.id = im.institute_id
        LEFT JOIN tests t ON i.id = t.institute_id
        LEFT JOIN documents d ON i.id = d.institute_id
        LEFT JOIN users u ON i.admin_id = u.id
        WHERE 1=1
      `;

      const params = [];
      let paramCount = 0;

      if (status) {
        query += ` AND i.status = $${++paramCount}`;
        params.push(status);
      }

      query += ` GROUP BY i.id, u.first_name, u.last_name ORDER BY i.created_at DESC`;
      query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
      params.push(limit, (page - 1) * limit);

      const result = await db.query(query, params);

      res.json({
        institutes: result.rows,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      });
    } catch (error) {
      console.error('Get all institutes error:', error);
      res.status(500).json({ error: 'Failed to fetch institutes' });
    }
  }

  // Get institute details for super admin
  async getInstituteDetails(req, res) {
    try {
      const { id } = req.params;

      // Get institute info
      const instituteResult = await db.query(`
        SELECT i.*, u.first_name || ' ' || u.last_name as admin_name, u.email as admin_email
        FROM institutes i
        LEFT JOIN users u ON i.admin_id = u.id
        WHERE i.id = $1
      `, [id]);

      if (instituteResult.rows.length === 0) {
        return res.status(404).json({ error: 'Institute not found' });
      }

      // Get students
      const studentsResult = await db.query(`
        SELECT u.id, u.first_name, u.last_name, u.email, u.phone, 
               im.roll_number, im.status, im.joined_at,
               COUNT(ta.id) as test_attempts
        FROM users u
        JOIN institute_members im ON u.id = im.user_id
        LEFT JOIN test_attempts ta ON u.id = ta.user_id
        WHERE im.institute_id = $1 AND im.role = 'student'
        GROUP BY u.id, im.roll_number, im.status, im.joined_at
        ORDER BY im.joined_at DESC
      `, [id]);

      // Get tests
      const testsResult = await db.query(`
        SELECT t.*, u.first_name || ' ' || u.last_name as created_by_name,
               COUNT(ta.id) as attempt_count
        FROM tests t
        LEFT JOIN users u ON t.created_by = u.id
        LEFT JOIN test_attempts ta ON t.id = ta.test_id
        WHERE t.institute_id = $1
        GROUP BY t.id, u.first_name, u.last_name
        ORDER BY t.created_at DESC
      `, [id]);

      // Get documents
      const documentsResult = await db.query(`
        SELECT d.*, u.first_name || ' ' || u.last_name as uploaded_by_name,
               COUNT(dc.id) as chunks_count
        FROM documents d
        LEFT JOIN users u ON d.uploaded_by = u.id
        LEFT JOIN document_chunks dc ON d.id = dc.document_id
        WHERE d.institute_id = $1
        GROUP BY d.id, u.first_name, u.last_name
        ORDER BY d.created_at DESC
      `, [id]);

      // Get AI generation stats
      const aiStatsResult = await db.query(`
        SELECT 
          COUNT(*) as total_jobs,
          COUNT(*) FILTER (WHERE status = 'completed') as completed_jobs,
          SUM(results_count) as total_questions_generated,
          SUM(cost_tokens) as total_tokens_used
        FROM ai_generation_jobs
        WHERE institute_id = $1
      `, [id]);

      res.json({
        institute: instituteResult.rows[0],
        students: studentsResult.rows,
        tests: testsResult.rows,
        documents: documentsResult.rows,
        aiStats: aiStatsResult.rows[0]
      });
    } catch (error) {
      console.error('Get institute details error:', error);
      res.status(500).json({ error: 'Failed to fetch institute details' });
    }
  }

  // Create new institute (super admin)
  async createInstitute(req, res) {
    try {
      const { 
        name, 
        contactEmail, 
        contactPhone, 
        description, 
        adminEmail,
        adminFirstName,
        adminLastName,
        seatsPurchased = 10
      } = req.body;

      if (!name || !contactEmail) {
        return res.status(400).json({ error: 'Name and contact email are required' });
      }

      // Generate unique code
      const code = name.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 10) + Date.now().toString().slice(-4);

      // Create institute
      const instituteResult = await db.query(`
        INSERT INTO institutes (name, code, description, contact_email, contact_phone, status, seats_purchased, is_approved)
        VALUES ($1, $2, $3, $4, $5, 'approved', $6, true)
        RETURNING id
      `, [name, code, description, contactEmail, contactPhone, seatsPurchased]);

      const instituteId = instituteResult.rows[0].id;

      // Create admin user if provided
      if (adminEmail && adminFirstName) {
        const tempPassword = Math.random().toString(36).slice(-8);
        const hashedPassword = await bcrypt.hash(tempPassword, 10);

        const adminResult = await db.query(`
          INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_verified, is_active)
          VALUES ($1, $2, $3, $4, 'institute', $5, true, true)
          RETURNING id
        `, [adminEmail, hashedPassword, adminFirstName, adminLastName, instituteId]);

        // Update institute with admin_id
        await db.query('UPDATE institutes SET admin_id = $1 WHERE id = $2', [adminResult.rows[0].id, instituteId]);

        // Log audit event
        await db.query(`
          SELECT log_audit_event($1, 'create', 'institute', $2, $3, $4, $5, $6)
        `, [
          req.user.id,
          instituteId,
          JSON.stringify({ name, adminEmail, seatsPurchased }),
          'Institute created by super admin',
          req.ip,
          req.get('User-Agent')
        ]);

        res.status(201).json({
          success: true,
          institute: { id: instituteId, name, code },
          admin: { email: adminEmail, tempPassword },
          message: 'Institute and admin created successfully'
        });
      } else {
        res.status(201).json({
          success: true,
          institute: { id: instituteId, name, code },
          message: 'Institute created successfully'
        });
      }
    } catch (error) {
      console.error('Create institute error:', error);
      if (error.code === '23505') {
        return res.status(400).json({ error: 'Institute code or email already exists' });
      }
      res.status(500).json({ error: 'Failed to create institute' });
    }
  }

  // Update institute
  async updateInstitute(req, res) {
    try {
      const { id } = req.params;
      const { name, description, contactEmail, contactPhone, status, seatsPurchased } = req.body;

      const result = await db.query(`
        UPDATE institutes 
        SET name = $1, description = $2, contact_email = $3, contact_phone = $4, 
            status = $5, seats_purchased = $6, updated_at = NOW()
        WHERE id = $7
        RETURNING *
      `, [name, description, contactEmail, contactPhone, status, seatsPurchased, id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Institute not found' });
      }

      // Log audit event
      await db.query(`
        SELECT log_audit_event($1, 'update', 'institute', $2, $3, $4, $5, $6)
      `, [
        req.user.id,
        id,
        JSON.stringify({ name, status, seatsPurchased }),
        'Institute updated by super admin',
        req.ip,
        req.get('User-Agent')
      ]);

      res.json({
        success: true,
        institute: result.rows[0],
        message: 'Institute updated successfully'
      });
    } catch (error) {
      console.error('Update institute error:', error);
      res.status(500).json({ error: 'Failed to update institute' });
    }
  }

  // Add student to institute (super admin)
  async addStudentToInstitute(req, res) {
    try {
      const { instituteId } = req.params;
      const { firstName, lastName, email, phone, rollNumber } = req.body;

      // Check seat availability
      const seatsCheck = await db.query(
        'SELECT seats_purchased, seats_used FROM institutes WHERE id = $1',
        [instituteId]
      );
      
      if (seatsCheck.rows[0].seats_used >= seatsCheck.rows[0].seats_purchased) {
        return res.status(400).json({ error: 'No available seats' });
      }

      // Create user
      const tempPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      const userResult = await db.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, phone, role, institute_id, is_verified, is_active)
        VALUES ($1, $2, $3, $4, $5, 'student', $6, true, true)
        RETURNING id
      `, [email, hashedPassword, firstName, lastName, phone, instituteId]);

      // Add to institute members
      await db.query(`
        INSERT INTO institute_members (institute_id, user_id, role, roll_number, status)
        VALUES ($1, $2, 'student', $3, 'active')
      `, [instituteId, userResult.rows[0].id, rollNumber]);

      res.status(201).json({
        success: true,
        student: { id: userResult.rows[0].id, email, tempPassword },
        message: 'Student added successfully'
      });
    } catch (error) {
      console.error('Add student error:', error);
      if (error.code === '23505') {
        return res.status(400).json({ error: 'Email already exists' });
      }
      res.status(500).json({ error: 'Failed to add student' });
    }
  }

  // Get super admin dashboard
  async getDashboard(req, res) {
    try {
      const [institutesResult, usersResult, testsResult, aiResult] = await Promise.all([
        db.query(`
          SELECT 
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE status = 'pending') as pending,
            COUNT(*) FILTER (WHERE status = 'approved') as approved
          FROM institutes
        `),
        db.query(`
          SELECT 
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE role = 'student') as students,
            COUNT(*) FILTER (WHERE role = 'institute') as institute_admins
          FROM users WHERE deleted_at IS NULL
        `),
        db.query(`
          SELECT 
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') as this_week
          FROM tests
        `),
        db.query(`
          SELECT 
            COUNT(*) as total_jobs,
            SUM(results_count) as total_questions,
            SUM(cost_tokens) as total_tokens
          FROM ai_generation_jobs WHERE status = 'completed'
        `)
      ]);

      res.json({
        institutes: institutesResult.rows[0],
        users: usersResult.rows[0],
        tests: testsResult.rows[0],
        ai: aiResult.rows[0]
      });
    } catch (error) {
      console.error('Get super admin dashboard error:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard data' });
    }
  }

  // Manage feature access for institutes
  async manageFeatureAccess(req, res) {
    try {
      const { instituteId, featureName, isEnabled } = req.body;
      const superAdminId = req.user.id;

      await db.query(`
        INSERT INTO feature_access (feature_name, institute_id, is_enabled, enabled_by)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (feature_name, institute_id)
        DO UPDATE SET is_enabled = $3, enabled_by = $4, updated_at = NOW()
      `, [featureName, instituteId, isEnabled, superAdminId]);

      res.json({
        success: true,
        message: `Feature ${featureName} ${isEnabled ? 'enabled' : 'disabled'} for institute`
      });
    } catch (error) {
      console.error('Manage feature access error:', error);
      res.status(500).json({ error: 'Failed to manage feature access' });
    }
  }

  // Get feature access status for all institutes
  async getFeatureAccess(req, res) {
    try {
      const { featureName } = req.query;

      let query = `
        SELECT 
          i.id as institute_id,
          i.name as institute_name,
          fa.feature_name,
          fa.is_enabled,
          fa.updated_at,
          u.first_name || ' ' || u.last_name as enabled_by_name
        FROM institutes i
        LEFT JOIN feature_access fa ON i.id = fa.institute_id
        LEFT JOIN users u ON fa.enabled_by = u.id
        WHERE i.status = 'approved'
      `;

      const params = [];
      if (featureName) {
        query += ` AND (fa.feature_name = $1 OR fa.feature_name IS NULL)`;
        params.push(featureName);
      }

      query += ` ORDER BY i.name, fa.feature_name`;

      const result = await db.query(query, params);
      res.json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Get feature access error:', error);
      res.status(500).json({ error: 'Failed to fetch feature access' });
    }
  }
}

module.exports = new SuperAdminController();