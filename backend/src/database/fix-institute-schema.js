const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function fixInstituteSchema() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Fixing institute schema...');
    
    // Add missing columns to institutes table
    const alterQueries = [
      `ALTER TABLE institutes ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended', 'cancelled'))`,
      `ALTER TABLE institutes ADD COLUMN IF NOT EXISTS seats_purchased INTEGER DEFAULT 0`,
      `ALTER TABLE institutes ADD COLUMN IF NOT EXISTS seats_used INTEGER DEFAULT 0`,
      `ALTER TABLE institutes ADD COLUMN IF NOT EXISTS billing_email VARCHAR(255)`,
      `ALTER TABLE institutes ADD COLUMN IF NOT EXISTS branding JSONB DEFAULT '{}'`,
      `ALTER TABLE institutes ADD COLUMN IF NOT EXISTS subdomain VARCHAR(50) UNIQUE`,
      `ALTER TABLE institutes ADD COLUMN IF NOT EXISTS plan VARCHAR(20) DEFAULT 'basic' CHECK (plan IN ('basic', 'premium', 'enterprise'))`
    ];

    for (const query of alterQueries) {
      try {
        await client.query(query);
        console.log('✅ Added column:', query.split('ADD COLUMN IF NOT EXISTS')[1]?.split(' ')[0]);
      } catch (error) {
        if (error.code !== '42701') { // Column already exists
          console.error('Error:', error.message);
        }
      }
    }

    // Create missing tables if they don't exist
    const createTableQueries = [
      `CREATE TABLE IF NOT EXISTS batches (
        id SERIAL PRIMARY KEY,
        institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50),
        description TEXT,
        capacity INTEGER,
        start_date DATE,
        end_date DATE,
        tags TEXT[],
        auto_assign_rule JSONB DEFAULT '{}',
        is_active BOOLEAN DEFAULT TRUE,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(institute_id, code)
      )`,
      
      `CREATE TABLE IF NOT EXISTS institute_members (
        id SERIAL PRIMARY KEY,
        institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'teacher', 'student')),
        batch_id INTEGER REFERENCES batches(id) ON DELETE SET NULL,
        roll_number VARCHAR(50),
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(institute_id, user_id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS announcements (
        id SERIAL PRIMARY KEY,
        institute_id INTEGER NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        scope VARCHAR(20) DEFAULT 'all' CHECK (scope IN ('all', 'batch')),
        batch_ids INTEGER[] DEFAULT '{}',
        scheduled_at TIMESTAMP,
        sent_at TIMESTAMP,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`
    ];

    for (const query of createTableQueries) {
      try {
        await client.query(query);
        const tableName = query.match(/CREATE TABLE IF NOT EXISTS (\w+)/)[1];
        console.log('✅ Created/verified table:', tableName);
      } catch (error) {
        console.error('Error creating table:', error.message);
      }
    }

    // Create indexes
    const indexQueries = [
      `CREATE INDEX IF NOT EXISTS idx_institutes_status ON institutes(status)`,
      `CREATE INDEX IF NOT EXISTS idx_batches_institute ON batches(institute_id)`,
      `CREATE INDEX IF NOT EXISTS idx_institute_members_institute ON institute_members(institute_id)`,
      `CREATE INDEX IF NOT EXISTS idx_institute_members_user ON institute_members(user_id)`
    ];

    for (const query of indexQueries) {
      try {
        await client.query(query);
        console.log('✅ Created index');
      } catch (error) {
        console.error('Index error:', error.message);
      }
    }

    console.log('🎉 Schema fix completed!');

  } catch (error) {
    console.error('❌ Schema fix failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  fixInstituteSchema()
    .then(() => {
      console.log('✅ Schema fix completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Schema fix failed:', error);
      process.exit(1);
    });
}

module.exports = { fixInstituteSchema };