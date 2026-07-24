const { Pool } = require('pg');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function applyPDFTestSchema() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Applying PDF Test schema...');
    
    // Read and execute the schema file
    const schemaPath = path.join(__dirname, 'pdf-test-schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    await client.query(schema);
    
    console.log('✅ PDF Test schema applied successfully!');
    
    // Verify tables were created
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('exam_categories', 'exam_subcategories', 'pdf_uploads', 'pdf_tests', 'pdf_test_questions', 'pdf_test_attempts')
      ORDER BY table_name
    `);
    
    console.log('📋 Created tables:', result.rows.map(row => row.table_name));
    
  } catch (error) {
    console.error('❌ Error applying PDF Test schema:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  applyPDFTestSchema()
    .then(() => {
      console.log('🎉 PDF Test feature setup complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Setup failed:', error);
      process.exit(1);
    });
}

module.exports = { applyPDFTestSchema };