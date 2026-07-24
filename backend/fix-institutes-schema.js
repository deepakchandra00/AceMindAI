require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function fixInstitutesSchema() {
  try {
    console.log('🔧 Fixing institutes schema...');

    // Create institutes table with proper schema
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institutes (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        contact_email VARCHAR(255) NOT NULL,
        contact_phone VARCHAR(20),
        address TEXT,
        admin_id INTEGER,
        seats_purchased INTEGER DEFAULT 10,
        seats_used INTEGER DEFAULT 0,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended')),
        settings JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Add missing columns if they don't exist
    const columns = [
      { name: 'status', type: 'VARCHAR(20) DEFAULT \'pending\'', check: 'CHECK (status IN (\'pending\', \'approved\', \'suspended\'))' },
      { name: 'seats_purchased', type: 'INTEGER DEFAULT 10' },
      { name: 'seats_used', type: 'INTEGER DEFAULT 0' },
      { name: 'admin_id', type: 'INTEGER' }
    ];

    for (const column of columns) {
      try {
        await pool.query(`ALTER TABLE institutes ADD COLUMN IF NOT EXISTS ${column.name} ${column.type}`);
        if (column.check) {
          await pool.query(`ALTER TABLE institutes DROP CONSTRAINT IF EXISTS institutes_${column.name}_check`);
          await pool.query(`ALTER TABLE institutes ADD CONSTRAINT institutes_${column.name}_check ${column.check}`);
        }
      } catch (error) {
        console.log(`Column ${column.name} might already exist:`, error.message);
      }
    }

    // Remove old columns that might conflict
    try {
      await pool.query(`ALTER TABLE institutes DROP COLUMN IF EXISTS is_approved`);
      await pool.query(`ALTER TABLE institutes DROP COLUMN IF EXISTS is_active`);
    } catch (error) {
      console.log('Old columns might not exist:', error.message);
    }

    console.log('✅ Institutes schema fixed successfully');
  } catch (error) {
    console.error('❌ Error fixing institutes schema:', error);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  fixInstitutesSchema();
}

module.exports = fixInstitutesSchema;