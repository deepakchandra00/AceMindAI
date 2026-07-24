const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const seedBasicData = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    console.log('🌱 Starting basic data seeding...');
    
    // Clear existing data from main tables
    console.log('🧹 Clearing existing data...');
    await client.query('DELETE FROM test_attempts');
    await client.query('DELETE FROM test_questions');
    await client.query('DELETE FROM tests');
    await client.query('DELETE FROM questions');
    await client.query('DELETE FROM users WHERE id > 1');
    await client.query('DELETE FROM institutes');
    
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Seed institutes
    console.log('🏢 Seeding institutes...');
    for (let i = 1; i <= 10; i++) {
      await client.query(`
        INSERT INTO institutes (name, code, description, is_approved)
        VALUES ($1, $2, $3, $4)
      `, [
        `Excellence Institute ${i}`,
        `INST${i.toString().padStart(3, '0')}`,
        `Leading coaching institute for competitive exams in region ${i}`,
        true
      ]);
    }
    
    // Seed users
    console.log('👥 Seeding users...');
    
    // Admin user
    await client.query(`
      INSERT INTO users (name, email, password, role, is_active)
      VALUES ($1, $2, $3, $4, $5)
    `, ['Admin User', 'admin@acemind.ai', hashedPassword, 'admin', true]);
    
    // Institute users
    for (let i = 1; i <= 10; i++) {
      await client.query(`
        INSERT INTO users (name, email, password, role, is_active, institute_id)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [
        `Institute Admin ${i}`,
        `institute${i}@example.com`,
        hashedPassword,
        'institute',
        true,
        i
      ]);
    }
    
    // Student users
    for (let i = 1; i <= 100; i++) {
      const instituteId = i <= 50 ? (i % 5) + 1 : null;
      await client.query(`
        INSERT INTO users (name, email, password, role, is_active, institute_id)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [
        `Student ${i}`,
        `student${i}@example.com`,
        hashedPassword,
        'student',
        true,
        instituteId
      ]);
    }
    
    // Seed questions
    console.log('❓ Seeding questions...');
    const subjects = ['Mathematics', 'General Knowledge', 'English', 'Reasoning', 'Current Affairs'];
    const examTypes = ['UPSC', 'SSC', 'Banking', 'Railway', 'State PSC'];
    const difficulties = ['easy', 'medium', 'hard'];
    
    const sampleQuestions = [
      "What is the capital of India?",
      "Who wrote the Indian Constitution?",
      "What is the square root of 144?",
      "Which planet is known as the Red Planet?",
      "Who is the current Prime Minister of India?",
      "What is the largest ocean in the world?",
      "In which year did India gain independence?",
      "What is the chemical symbol for gold?",
      "Who invented the telephone?",
      "What is the currency of Japan?"
    ];
    
    for (let i = 0; i < 500; i++) {
      const subject = subjects[Math.floor(Math.random() * subjects.length)];
      const examType = examTypes[Math.floor(Math.random() * examTypes.length)];
      const difficulty = difficulties[Math.floor(Math.random() * difficulties.length)];
      const questionText = sampleQuestions[Math.floor(Math.random() * sampleQuestions.length)] + ` (${subject} - ${i})`;
      const embedding = JSON.stringify(Array(384).fill(0).map(() => Math.random() - 0.5));
      
      await client.query(`
        INSERT INTO questions (question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, subject, exam_type, difficulty, year, source, embedding)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      `, [
        questionText,
        'Option A',
        'Option B', 
        'Option C',
        'Option D',
        ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)],
        `This is the explanation for question ${i + 1}`,
        subject,
        examType,
        difficulty,
        2020 + (i % 4),
        'Generated',
        embedding
      ]);
    }
    
    // Seed tests
    console.log('📝 Seeding tests...');
    for (let i = 1; i <= 25; i++) {
      const subject = subjects[Math.floor(Math.random() * subjects.length)];
      const examType = examTypes[Math.floor(Math.random() * examTypes.length)];
      const difficulty = difficulties[Math.floor(Math.random() * difficulties.length)];
      const totalQuestions = [25, 50, 75, 100][Math.floor(Math.random() * 4)];
      
      const result = await client.query(`
        INSERT INTO tests (title, description, subject, exam_type, duration, total_questions, difficulty, is_active, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
      `, [
        `Practice Test ${i}`,
        `Comprehensive practice test covering ${subject} - Test ${i}`,
        subject,
        examType,
        [30, 60, 90, 120][Math.floor(Math.random() * 4)],
        totalQuestions,
        difficulty,
        true,
        Math.floor(Math.random() * 10) + 2 // Institute users
      ]);
      
      // Add random questions to each test
      const testId = result.rows[0].id;
      const questionIds = await client.query('SELECT id FROM questions ORDER BY RANDOM() LIMIT $1', [totalQuestions]);
      
      for (let j = 0; j < questionIds.rows.length; j++) {
        await client.query(`
          INSERT INTO test_questions (test_id, question_id, question_order)
          VALUES ($1, $2, $3)
        `, [testId, questionIds.rows[j].id, j + 1]);
      }
    }
    
    // Generate test attempts for realistic data
    console.log('📊 Seeding test attempts...');
    for (let i = 1; i <= 200; i++) {
      const userId = (i % 100) + 12; // Student users start from id 12
      const testId = (i % 25) + 1;
      const score = Math.floor(Math.random() * 40) + 60; // 60-100 score
      
      await client.query(`
        INSERT INTO test_attempts (user_id, test_id, score, time_taken, completed_at, status)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [
        userId,
        testId,
        score,
        Math.floor(Math.random() * 60) + 30,
        new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        'completed'
      ]);
    }
    
    await client.query('COMMIT');
    console.log('✅ Basic data seeding completed successfully!');
    console.log(`
📊 Seeded Data Summary:
- 🏢 Institutes: 10
- 👥 Users: 111 (1 admin, 10 institutes, 100 students)
- ❓ Questions: 500
- 📝 Tests: 25
- 📊 Test Attempts: 200
    `);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    client.release();
  }
};

if (require.main === module) {
  seedBasicData()
    .then(() => {
      console.log('🎉 Database seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Database seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedBasicData };