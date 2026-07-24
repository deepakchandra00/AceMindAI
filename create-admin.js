require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Client } = require('pg');

async function createAdmin() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  
  try {
    await client.connect();
    
    const hashedPassword = await bcrypt.hash('admin123', 12);
    const userId = 'admin_' + Date.now();
    const profileId = 'profile_' + Date.now();
    
    await client.query(`
      INSERT INTO "User" (id, name, email, "passwordHash", role, "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
    `, [userId, 'Super Admin', 'admin@acemind.ai', hashedPassword, 'SUPER_ADMIN']);
    
    await client.query(`
      INSERT INTO "UserProfile" (id, "userId", bio, preferences, "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, NOW(), NOW())
    `, [profileId, userId, 'System Administrator', JSON.stringify({theme: 'light'})]);
    
    console.log('✅ Admin user created: admin@acemind.ai / admin123');
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await client.end();
  }
}

createAdmin();