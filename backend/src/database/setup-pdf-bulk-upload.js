const { Pool } = require('pg');
const fs = require('fs').promises;
const path = require('path');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function setupPdfBulkUpload() {
  const client = await pool.connect();
  
  try {
    console.log('Setting up PDF Bulk Upload feature...');
    
    // Read and execute schema
    const schemaPath = path.join(__dirname, 'pdf-bulk-upload-schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    await client.query(schema);
    console.log('✅ PDF Bulk Upload schema created successfully');
    
    // Enable feature for all existing institutes by default
    await client.query(`
      INSERT INTO feature_access (feature_name, institute_id, is_enabled)
      SELECT 'pdf_bulk_upload', id, true
      FROM institutes
      WHERE status = 'approved'
      ON CONFLICT (feature_name, institute_id) DO NOTHING
    `);
    console.log('✅ PDF Bulk Upload feature enabled for existing institutes');
    
    console.log('🎉 PDF Bulk Upload setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Error setting up PDF Bulk Upload:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run setup if called directly
if (require.main === module) {
  setupPdfBulkUpload()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { setupPdfBulkUpload };