const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const applySchema = async () => {
  const client = await pool.connect();
  
  try {
    console.log('📋 Applying comprehensive schema...');
    
    const schemaPath = path.join(__dirname, 'comprehensive-schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Split by semicolon and execute each statement
    const statements = schema.split(';').filter(stmt => stmt.trim().length > 0);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i].trim();
      if (statement) {
        try {
          await client.query(statement);
          console.log(`✅ Executed statement ${i + 1}/${statements.length}`);
        } catch (error) {
          if (error.code === '42P07' || error.code === '42710') {
            console.log(`⚠️  Skipped (already exists): statement ${i + 1}`);
          } else {
            console.error(`❌ Error in statement ${i + 1}:`, error.message);
          }
        }
      }
    }
    
    console.log('✅ Schema application completed!');
    
  } catch (error) {
    console.error('❌ Schema application failed:', error);
    throw error;
  } finally {
    client.release();
  }
};

if (require.main === module) {
  applySchema()
    .then(() => {
      console.log('🎉 Schema applied successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Schema application failed:', error);
      process.exit(1);
    });
}

module.exports = { applySchema };