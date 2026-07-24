require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function checkSchema() {
  try {
    console.log('🔍 Checking existing schema...');

    // Check exam_categories table structure
    const examCategoriesSchema = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'exam_categories'
      ORDER BY ordinal_position;
    `);

    console.log('Exam Categories table structure:');
    console.table(examCategoriesSchema.rows);

    // Check questions table structure
    const questionsSchema = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'questions'
      ORDER BY ordinal_position;
    `);

    console.log('Questions table structure:');
    console.table(questionsSchema.rows);

    // Check existing data
    const examCategoriesData = await pool.query('SELECT * FROM exam_categories LIMIT 5');
    console.log('Existing exam categories:');
    console.table(examCategoriesData.rows);

  } catch (error) {
    console.error('❌ Error checking schema:', error);
  } finally {
    await pool.end();
  }
}

checkSchema();