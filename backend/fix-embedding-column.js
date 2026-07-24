require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function fixEmbeddingColumn() {
  try {
    console.log('🔧 Fixing embedding column...');

    // Change embedding column from vector to JSONB
    await pool.query(`
      ALTER TABLE questions 
      ALTER COLUMN embedding TYPE JSONB USING embedding::text::jsonb;
    `);

    console.log('✅ Embedding column fixed successfully');
  } catch (error) {
    console.error('❌ Error fixing embedding column:', error);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  fixEmbeddingColumn();
}

module.exports = fixEmbeddingColumn;