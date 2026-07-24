const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function fixBookmarks() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Fixing user_bookmarks table...');
    
    // Drop existing table if it exists
    await client.query('DROP TABLE IF EXISTS user_bookmarks CASCADE');
    
    // Create the table with correct structure
    await client.query(`
      CREATE TABLE user_bookmarks (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content_type VARCHAR(50) NOT NULL,
        content_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, content_type, content_id)
      )
    `);
    
    // Create index
    await client.query(`
      CREATE INDEX idx_user_bookmarks_user_type ON user_bookmarks(user_id, content_type)
    `);
    
    console.log('✅ user_bookmarks table fixed!');
    
  } catch (error) {
    console.error('❌ Fix failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

fixBookmarks()
  .then(() => {
    console.log('🎉 Bookmarks fix completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fix failed:', error);
    process.exit(1);
  });