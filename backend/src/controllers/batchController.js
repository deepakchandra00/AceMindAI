const db = require('../config/database');

class BatchController {
  // List batches for institute
  async getBatches(req, res) {
    try {
      const { instituteId } = req.params;
      
      const result = await db.query(`
        SELECT b.*, 
               COUNT(im.id) as student_count,
               u.first_name || ' ' || u.last_name as created_by_name
        FROM batches b
        LEFT JOIN institute_members im ON b.id = im.batch_id AND im.role = 'student'
        LEFT JOIN users u ON b.created_by = u.id
        WHERE b.institute_id = $1 AND b.is_active = true
        GROUP BY b.id, u.first_name, u.last_name
        ORDER BY b.created_at DESC
      `, [instituteId]);

      res.json({ batches: result.rows });
    } catch (error) {
      console.error('Get batches error:', error);
      res.status(500).json({ error: 'Failed to fetch batches' });
    }
  }

  // Create batch
  async createBatch(req, res) {
    try {
      const { instituteId } = req.params;
      const { name, code, description, capacity, startDate, endDate, tags } = req.body;

      const result = await db.query(`
        INSERT INTO batches (institute_id, name, code, description, capacity, start_date, end_date, tags, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `, [instituteId, name, code, description, capacity, startDate, endDate, tags, req.user.id]);

      res.status(201).json({
        success: true,
        batch: result.rows[0]
      });
    } catch (error) {
      console.error('Create batch error:', error);
      if (error.code === '23505') {
        return res.status(400).json({ error: 'Batch code already exists' });
      }
      res.status(500).json({ error: 'Failed to create batch' });
    }
  }

  // Update batch
  async updateBatch(req, res) {
    try {
      const { batchId } = req.params;
      const { name, description, capacity, startDate, endDate, tags } = req.body;

      const result = await db.query(`
        UPDATE batches 
        SET name = $1, description = $2, capacity = $3, start_date = $4, end_date = $5, tags = $6
        WHERE id = $7
        RETURNING *
      `, [name, description, capacity, startDate, endDate, tags, batchId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Batch not found' });
      }

      res.json({
        success: true,
        batch: result.rows[0]
      });
    } catch (error) {
      console.error('Update batch error:', error);
      res.status(500).json({ error: 'Failed to update batch' });
    }
  }

  // Assign students to batch
  async assignStudents(req, res) {
    try {
      const { batchId } = req.params;
      const { studentIds } = req.body;

      await db.query(`
        UPDATE institute_members 
        SET batch_id = $1 
        WHERE user_id = ANY($2::int[])
      `, [batchId, studentIds]);

      res.json({
        success: true,
        message: `${studentIds.length} students assigned to batch`
      });
    } catch (error) {
      console.error('Assign students error:', error);
      res.status(500).json({ error: 'Failed to assign students' });
    }
  }

  // Get batch students
  async getBatchStudents(req, res) {
    try {
      const { batchId } = req.params;

      const result = await db.query(`
        SELECT u.id, u.first_name, u.last_name, u.email, u.phone,
               im.roll_number, im.status, im.joined_at
        FROM users u
        JOIN institute_members im ON u.id = im.user_id
        WHERE im.batch_id = $1 AND im.role = 'student'
        ORDER BY im.roll_number, u.first_name
      `, [batchId]);

      res.json({ students: result.rows });
    } catch (error) {
      console.error('Get batch students error:', error);
      res.status(500).json({ error: 'Failed to fetch batch students' });
    }
  }
}

module.exports = new BatchController();