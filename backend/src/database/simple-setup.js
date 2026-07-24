const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function simpleSetup() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 Setting up institute module...');
    
    // Add missing columns to institutes
    await client.query(`ALTER TABLE institutes ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending'`);
    await client.query(`ALTER TABLE institutes ADD COLUMN IF NOT EXISTS seats_purchased INTEGER DEFAULT 0`);
    await client.query(`ALTER TABLE institutes ADD COLUMN IF NOT EXISTS seats_used INTEGER DEFAULT 0`);
    console.log('✅ Added institute columns');

    // Create simple institute_members table
    await client.query(`
      CREATE TABLE IF NOT EXISTS institute_members (
        id SERIAL PRIMARY KEY,
        institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL DEFAULT 'student',
        roll_number VARCHAR(50),
        status VARCHAR(20) DEFAULT 'active',
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(institute_id, user_id)
      )
    `);
    console.log('✅ Created institute_members table');

    // Create sample data
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    // Create test institute
    const instituteResult = await client.query(`
      INSERT INTO institutes (name, code, description, contact_email, contact_phone, is_approved, status, seats_purchased)
      VALUES ('Test Institute', 'test2024', 'Test institute for development', 'admin@test.com', '+91-9876543210', true, 'approved', 50)
      ON CONFLICT (code) DO UPDATE SET
        name = EXCLUDED.name,
        status = EXCLUDED.status,
        seats_purchased = EXCLUDED.seats_purchased
      RETURNING id
    `);
    const instituteId = instituteResult.rows[0].id;
    console.log('✅ Created test institute:', instituteId);

    // Create admin user
    const adminResult = await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_verified, is_active)
      VALUES ('admin@test.com', $1, 'Test', 'Admin', 'institute', $2, true, true)
      ON CONFLICT (email) DO UPDATE SET
        institute_id = EXCLUDED.institute_id,
        role = EXCLUDED.role
      RETURNING id
    `, [hashedPassword, instituteId]);
    console.log('✅ Created admin user');

    // Create test students
    const studentPassword = await bcrypt.hash('student123', 10);
    const students = [
      { name: 'John Doe', email: 'john@test.com' },
      { name: 'Jane Smith', email: 'jane@test.com' },
      { name: 'Bob Johnson', email: 'bob@test.com' }
    ];

    for (const student of students) {
      const userResult = await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_verified, is_active)
        VALUES ($1, $2, $3, $4, 'student', $5, true, true)
        ON CONFLICT (email) DO UPDATE SET
          institute_id = EXCLUDED.institute_id,
          role = EXCLUDED.role
        RETURNING id
      `, [student.email, studentPassword, student.name.split(' ')[0], student.name.split(' ')[1], instituteId]);

      await client.query(`
        INSERT INTO institute_members (institute_id, user_id, role, status)
        VALUES ($1, $2, 'student', 'active')
        ON CONFLICT (institute_id, user_id) DO NOTHING
      `, [instituteId, userResult.rows[0].id]);
    }

    // Update seat count
    await client.query(`
      UPDATE institutes 
      SET seats_used = (
        SELECT COUNT(*) 
        FROM institute_members 
        WHERE institute_id = $1 AND role = 'student'
      )
      WHERE id = $1
    `, [instituteId]);

    console.log('✅ Created test students');
    console.log('🎉 Setup completed!');
    console.log('\n📋 Login Credentials:');
    console.log('Institute Admin: admin@test.com / admin123');
    console.log('Student: john@test.com / student123');

  } catch (error) {
    console.error('❌ Setup failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  simpleSetup()
    .then(() => {
      console.log('✅ Setup completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Setup failed:', error);
      process.exit(1);
    });
}

module.exports = { simpleSetup };