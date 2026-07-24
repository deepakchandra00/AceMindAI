require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function fixQuestionsSchema() {
  try {
    console.log('🔧 Fixing questions schema...');

    // Create exam_categories table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exam_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create questions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS questions (
        id SERIAL PRIMARY KEY,
        question_text TEXT NOT NULL,
        question_type VARCHAR(20) DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'subjective', 'coding', 'true_false')),
        options JSONB,
        correct_answer TEXT NOT NULL,
        explanation TEXT,
        difficulty_level INTEGER DEFAULT 3 CHECK (difficulty_level BETWEEN 1 AND 5),
        exam_category_id INTEGER REFERENCES exam_categories(id),
        subject VARCHAR(100) NOT NULL,
        topic VARCHAR(200),
        year INTEGER,
        source VARCHAR(200),
        embedding JSONB,
        institute_id INTEGER,
        created_by INTEGER,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Insert default exam categories
    const categories = [
      ['UPSC', 'Union Public Service Commission'],
      ['SSC', 'Staff Selection Commission'],
      ['Banking', 'Banking Sector Exams'],
      ['Railway', 'Railway Recruitment Board'],
      ['General', 'General Knowledge and Aptitude']
    ];

    for (const [name, description] of categories) {
      try {
        await pool.query(
          'INSERT INTO exam_categories (name, description) VALUES ($1, $2)',
          [name, description]
        );
      } catch (error) {
        if (error.code !== '23505') throw error; // Ignore duplicate key errors
      }
    }

    console.log('✅ Questions schema fixed successfully');
  } catch (error) {
    console.error('❌ Error fixing questions schema:', error);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  fixQuestionsSchema();
}

module.exports = fixQuestionsSchema;