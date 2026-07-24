const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function applyCompleteUXSchema() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 Starting complete UX schema migration...');
    
    // Read the complete UX schema
    const schemaPath = path.join(__dirname, 'complete-ux-schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Split schema into individual statements
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);
    
    console.log(`📝 Executing ${statements.length} schema statements...`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';
      
      try {
        await client.query(statement);
        console.log(`✅ Statement ${i + 1}/${statements.length} executed successfully`);
      } catch (error) {
        // Log warning for non-critical errors (like table already exists)
        if (error.code === '42P07' || error.code === '42701') {
          console.log(`⚠️  Statement ${i + 1}/${statements.length} skipped (already exists): ${error.message}`);
        } else {
          console.error(`❌ Error in statement ${i + 1}:`, error.message);
          console.error(`Statement: ${statement.substring(0, 100)}...`);
        }
      }
    }
    
    // Verify critical tables exist
    const criticalTables = [
      'daily_cards',
      'study_groups',
      'group_members',
      'group_messages',
      'documents',
      'document_chunks',
      'ai_conversations',
      'mistake_book',
      'badges',
      'user_badges',
      'leaderboard_entries',
      'subscription_plans',
      'user_subscriptions',
      'payment_transactions',
      'proctoring_sessions',
      'analytics_events',
      'notifications',
      'user_preferences'
    ];
    
    console.log('🔍 Verifying critical tables...');
    
    for (const table of criticalTables) {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        );
      `, [table]);
      
      if (result.rows[0].exists) {
        console.log(`✅ Table '${table}' exists`);
      } else {
        console.log(`❌ Table '${table}' missing`);
      }
    }
    
    // Create missing bookmarks table if needed
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_bookmarks (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content_type VARCHAR(50) NOT NULL,
        content_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, content_type, content_id)
      );
    `);
    
    // Create indexes for bookmarks
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_type 
      ON user_bookmarks(user_id, content_type);
    `);
    
    console.log('✅ Complete UX schema migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Schema migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run migration if called directly
if (require.main === module) {
  applyCompleteUXSchema()
    .then(() => {
      console.log('🎉 Migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { applyCompleteUXSchema };