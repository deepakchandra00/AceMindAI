const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function createMissingTables() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Creating missing tables...');
    
    // Create institute_members table without batch_id first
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

    // Add batch_id column after batches table exists
    await client.query(`
      ALTER TABLE institute_members 
      ADD COLUMN IF NOT EXISTS batch_id INTEGER REFERENCES batches(id) ON DELETE SET NULL
    `);
    console.log('✅ Added batch_id to institute_members');

    // Create other missing tables
    const tables = [
      {
        name: 'assignments',
        sql: `CREATE TABLE IF NOT EXISTS assignments (
          id SERIAL PRIMARY KEY,
          institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          problem_text TEXT NOT NULL,
          attachments JSONB DEFAULT '[]',
          due_date TIMESTAMP,
          max_score INTEGER DEFAULT 100,
          grading_rubric JSONB DEFAULT '{}',
          batch_ids INTEGER[] DEFAULT '{}',
          created_by INTEGER REFERENCES users(id),
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`
      },
      {
        name: 'assignment_submissions',
        sql: `CREATE TABLE IF NOT EXISTS assignment_submissions (
          id SERIAL PRIMARY KEY,
          assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          submission_text TEXT,
          attachments JSONB DEFAULT '[]',
          score INTEGER,
          feedback TEXT,
          graded_by INTEGER REFERENCES users(id),
          graded_at TIMESTAMP,
          submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(assignment_id, user_id)
        )`
      },
      {
        name: 'library_materials',
        sql: `CREATE TABLE IF NOT EXISTS library_materials (
          id SERIAL PRIMARY KEY,
          institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          file_url TEXT NOT NULL,
          file_type VARCHAR(50),
          file_size INTEGER,
          subject VARCHAR(100),
          topic VARCHAR(100),
          batch_ids INTEGER[] DEFAULT '{}',
          uploaded_by INTEGER REFERENCES users(id),
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`
      },
      {
        name: 'invoices',
        sql: `CREATE TABLE IF NOT EXISTS invoices (
          id SERIAL PRIMARY KEY,
          institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
          invoice_number VARCHAR(100) UNIQUE NOT NULL,
          amount DECIMAL(10,2) NOT NULL,
          currency VARCHAR(3) DEFAULT 'INR',
          status VARCHAR(20) DEFAULT 'pending',
          seats_purchased INTEGER,
          razorpay_order_id VARCHAR(255),
          razorpay_payment_id VARCHAR(255),
          payment_method VARCHAR(50),
          paid_at TIMESTAMP,
          due_date TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`
      },
      {
        name: 'attendance',
        sql: `CREATE TABLE IF NOT EXISTS attendance (
          id SERIAL PRIMARY KEY,
          institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          test_id INTEGER REFERENCES tests(id) ON DELETE CASCADE,
          batch_id INTEGER REFERENCES batches(id) ON DELETE SET NULL,
          attendance_type VARCHAR(20) NOT NULL,
          status VARCHAR(20) DEFAULT 'present',
          marked_by INTEGER REFERENCES users(id),
          marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          notes TEXT
        )`
      }
    ];

    for (const table of tables) {
      await client.query(table.sql);
      console.log(`✅ Created ${table.name} table`);
    }

    console.log('🎉 All tables created successfully!');

  } catch (error) {
    console.error('❌ Table creation failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  createMissingTables()
    .then(() => {
      console.log('✅ Table creation completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Table creation failed:', error);
      process.exit(1);
    });
}

module.exports = { createMissingTables };