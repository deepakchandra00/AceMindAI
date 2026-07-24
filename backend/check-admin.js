require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function checkAdmin() {
  try {
    console.log('🔍 Checking admin user...');

    // Check if admin exists
    const result = await pool.query('SELECT * FROM users WHERE email = $1', ['admin@acemind.ai']);
    
    if (result.rows.length === 0) {
      console.log('Creating admin user...');
      const passwordHash = await bcrypt.hash('admin123', 12);
      
      await pool.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
        VALUES ($1, $2, 'Admin', 'User', 'admin', true)
      `, ['admin@acemind.ai', passwordHash]);
      
      console.log('✅ Admin user created');
    } else {
      console.log('✅ Admin user exists');
      console.log('User details:', {
        id: result.rows[0].id,
        email: result.rows[0].email,
        role: result.rows[0].role,
        is_active: result.rows[0].is_active
      });
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

checkAdmin();