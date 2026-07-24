require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function createAdmin() {
  try {
    console.log('🔧 Creating admin user...');

    const email = 'admin@acemind.ai';
    const password = 'admin123';
    const passwordHash = await bcrypt.hash(password, 12);

    // Check if admin already exists
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    
    if (existing.rows.length > 0) {
      console.log('Admin user already exists');
      return;
    }

    // Create admin user
    const result = await pool.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
      VALUES ($1, $2, 'Admin', 'User', 'admin', true)
      RETURNING id, email, role
    `, [email, passwordHash]);

    console.log('✅ Admin user created successfully:');
    console.log('Email:', email);
    console.log('Password:', password);
    console.log('User ID:', result.rows[0].id);
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  createAdmin();
}

module.exports = createAdmin;