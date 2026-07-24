require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function fixAllTables() {
  try {
    console.log('🔧 Creating missing tables...');

    // Tests table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tests (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        test_type VARCHAR(50) NOT NULL,
        exam_category_id INTEGER REFERENCES exam_categories(id),
        duration_minutes INTEGER DEFAULT 60,
        total_questions INTEGER DEFAULT 0,
        total_marks INTEGER DEFAULT 0,
        passing_marks INTEGER DEFAULT 0,
        is_scheduled BOOLEAN DEFAULT false,
        scheduled_at TIMESTAMP,
        institute_id INTEGER,
        created_by INTEGER,
        settings JSONB DEFAULT '{}',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Test questions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS test_questions (
        id SERIAL PRIMARY KEY,
        test_id INTEGER REFERENCES tests(id) ON DELETE CASCADE,
        question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
        question_order INTEGER NOT NULL,
        marks INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(test_id, question_id)
      );
    `);

    // Test attempts table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS test_attempts (
        id SERIAL PRIMARY KEY,
        test_id INTEGER REFERENCES tests(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        submitted_at TIMESTAMP,
        duration_seconds INTEGER,
        total_questions INTEGER DEFAULT 0,
        attempted_questions INTEGER DEFAULT 0,
        correct_answers INTEGER DEFAULT 0,
        score DECIMAL(10,2) DEFAULT 0,
        percentage DECIMAL(5,2) DEFAULT 0,
        is_completed BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // User answers table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_answers (
        id SERIAL PRIMARY KEY,
        test_attempt_id INTEGER REFERENCES test_attempts(id) ON DELETE CASCADE,
        question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
        user_answer TEXT,
        is_correct BOOLEAN DEFAULT false,
        time_taken_seconds INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(test_attempt_id, question_id)
      );
    `);

    // User progress table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_progress (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        exam_category_id INTEGER REFERENCES exam_categories(id),
        subject VARCHAR(100),
        total_questions_attempted INTEGER DEFAULT 0,
        correct_answers INTEGER DEFAULT 0,
        accuracy_percentage DECIMAL(5,2) DEFAULT 0,
        streak_days INTEGER DEFAULT 0,
        last_activity_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, exam_category_id, subject)
      );
    `);

    console.log('✅ All tables created successfully');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  fixAllTables();
}

module.exports = fixAllTables;