require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function fixAdminPassword() {
  try {
    console.log('🔧 Fixing admin password...');

    const passwordHash = await bcrypt.hash('admin123', 12);
    
    await pool.query(`
      UPDATE users 
      SET password_hash = $1 
      WHERE email = 'admin@acemind.ai'
    `, [passwordHash]);
    
    console.log('✅ Admin password updated');

    // Test the password
    const result = await pool.query('SELECT password_hash FROM users WHERE email = $1', ['admin@acemind.ai']);
    const isValid = await bcrypt.compare('admin123', result.rows[0].password_hash);
    console.log('Password test:', isValid ? '✅ Valid' : '❌ Invalid');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

fixAdminPassword();