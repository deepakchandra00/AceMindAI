const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: "postgresql://neondb_owner:npg_9AnlW3XtBqFT@ep-soft-hill-advktenz-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
  ssl: { rejectUnauthorized: false }
});

async function runFixedMigration() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 Running fixed database migration...');
    
    const sqlFile = fs.readFileSync(path.join(__dirname, 'fix-schema.sql'), 'utf8');
    
    await client.query(sqlFile);
    
    console.log('✅ Database migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runFixedMigration().catch(console.error);