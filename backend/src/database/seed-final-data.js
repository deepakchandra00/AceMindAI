const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const seedFinalData = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    console.log('🌱 Starting final data seeding...');
    
    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await client.query('DELETE FROM test_attempts');
    await client.query('DELETE FROM test_questions');
    await client.query('DELETE FROM tests');
    await client.query('DELETE FROM questions');
    await client.query('DELETE FROM exam_categories');
    await client.query('DELETE FROM users');
    await client.query('DELETE FROM institutes');
    
    // Reset sequences
    await client.query('ALTER SEQUENCE users_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE institutes_id_seq RESTART WITH 1');
    await client.query('ALTER SEQUENCE exam_categories_id_seq RESTART WITH 1');
    
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Seed exam categories
    console.log('📚 Seeding exam categories...');
    const categories = [
      { name: 'UPSC Civil Services', code: 'UPSC' },
      { name: 'SSC Combined Graduate Level', code: 'SSC_CGL' },
      { name: 'Banking Exams', code: 'BANKING' },
      { name: 'Railway Recruitment', code: 'RAILWAY' },
      { name: 'State PSC', code: 'STATE_PSC' }
    ];
    
    for (const category of categories) {
      await client.query(`
        INSERT INTO exam_categories (name, code, description, is_active)
        VALUES ($1, $2, $3, $4)
      `, [category.name, category.code, `Preparation for ${category.name}`, true]);
    }
    
    // Seed institutes
    console.log('🏢 Seeding institutes...');
    for (let i = 1; i <= 10; i++) {
      await client.query(`
        INSERT INTO institutes (name, code, description, is_approved, is_active)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        `Excellence Institute ${i}`,
        `INST${i.toString().padStart(3, '0')}`,
        `Leading coaching institute for competitive exams in region ${i}`,
        true,
        true
      ]);
    }
    
    // Seed users
    console.log('👥 Seeding users...');
    
    // Admin user
    await client.query(`
      INSERT INTO users (email, password_hash, role, first_name, last_name, is_verified, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, ['admin@acemind.ai', hashedPassword, 'admin', 'Admin', 'User', true, true]);
    
    console.log('✅ Created admin user: admin@acemind.ai / password123');
    
    // Institute users
    for (let i = 1; i <= 10; i++) {
      await client.query(`
        INSERT INTO users (email, password_hash, role, first_name, last_name, is_verified, is_active, institute_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        `institute${i}@example.com`,
        hashedPassword,
        'institute',
        `Institute`,
        `Admin ${i}`,
        true,
        true,
        i
      ]);
    }
    
    // Student users
    for (let i = 1; i <= 100; i++) {
      const instituteId = i <= 50 ? (i % 5) + 1 : null;
      await client.query(`
        INSERT INTO users (email, password_hash, role, first_name, last_name, is_verified, is_active, institute_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        `student${i}@example.com`,
        hashedPassword,
        'student',
        `Student`,
        `${i}`,
        true,
        true,
        instituteId
      ]);
    }
    
    // Seed questions
    console.log('❓ Seeding questions...');
    const subjects = ['Mathematics', 'General Knowledge', 'English', 'Reasoning', 'Current Affairs'];
    const topics = ['Algebra', 'History', 'Grammar', 'Logic', 'Politics'];
    
    const sampleQuestions = [
      { text: "What is the capital of India?", options: ["Mumbai", "Delhi", "Kolkata", "Chennai"], correct: "Delhi" },
      { text: "Who wrote the Indian Constitution?", options: ["Gandhi", "Nehru", "Ambedkar", "Patel"], correct: "Ambedkar" },
      { text: "What is the square root of 144?", options: ["10", "11", "12", "13"], correct: "12" },
      { text: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], correct: "Mars" },
      { text: "Who is known as the Father of the Nation?", options: ["Nehru", "Gandhi", "Patel", "Bose"], correct: "Gandhi" }
    ];
    
    for (let i = 0; i < 500; i++) {
      const subject = subjects[Math.floor(Math.random() * subjects.length)];
      const topic = topics[Math.floor(Math.random() * topics.length)];
      const categoryId = (i % 5) + 1;
      const questionData = sampleQuestions[Math.floor(Math.random() * sampleQuestions.length)];
      const embedding = JSON.stringify(Array(1536).fill(0).map(() => Math.random() - 0.5));
      
      await client.query(`
        INSERT INTO questions (
          question_text, question_type, options, correct_answer, explanation, 
          difficulty_level, exam_category_id, subject, topic, year, source, 
          embedding, created_by, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      `, [
        `${questionData.text} (${subject} - ${i})`,
        'mcq',
        JSON.stringify(questionData.options),
        questionData.correct,
        `This is the explanation for question ${i + 1}`,
        Math.floor(Math.random() * 5) + 1,
        categoryId,
        subject,
        topic,
        2020 + (i % 4),
        'Generated',
        embedding,
        1, // Admin user
        true
      ]);
    }
    
    // Seed tests
    console.log('📝 Seeding tests...');
    for (let i = 1; i <= 25; i++) {
      const categoryId = (i % 5) + 1;
      const totalQuestions = [25, 50, 75, 100][Math.floor(Math.random() * 4)];
      
      const result = await client.query(`
        INSERT INTO tests (
          title, description, test_type, exam_category_id, created_by,
          duration_minutes, total_questions, total_marks, passing_marks, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id
      `, [
        `Practice Test ${i}`,
        `Comprehensive practice test ${i}`,
        'practice',
        categoryId,
        Math.floor(Math.random() * 10) + 2, // Institute users
        [30, 60, 90, 120][Math.floor(Math.random() * 4)],
        totalQuestions,
        totalQuestions,
        Math.floor(totalQuestions * 0.4),
        true
      ]);
      
      // Add random questions to each test
      const testId = result.rows[0].id;
      const questionIds = await client.query('SELECT id FROM questions ORDER BY RANDOM() LIMIT $1', [totalQuestions]);
      
      for (let j = 0; j < questionIds.rows.length; j++) {
        await client.query(`
          INSERT INTO test_questions (test_id, question_id, question_order, marks)
          VALUES ($1, $2, $3, $4)
        `, [testId, questionIds.rows[j].id, j + 1, 1]);
      }
    }
    
    // Generate test attempts
    console.log('📊 Seeding test attempts...');
    for (let i = 1; i <= 200; i++) {
      const userId = (i % 100) + 12; // Student users start from id 12
      const testId = (i % 25) + 1;
      const totalQuestions = 50;
      const attemptedQuestions = Math.floor(Math.random() * 20) + 30;
      const correctAnswers = Math.floor(attemptedQuestions * (0.4 + Math.random() * 0.4));
      const score = (correctAnswers / totalQuestions) * 100;
      
      await client.query(`
        INSERT INTO test_attempts (
          test_id, user_id, submitted_at, duration_seconds, total_questions,
          attempted_questions, correct_answers, score, percentage, is_completed
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `, [
        testId,
        userId,
        new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        Math.floor(Math.random() * 3600) + 1800,
        totalQuestions,
        attemptedQuestions,
        correctAnswers,
        score,
        score,
        true
      ]);
    }
    
    await client.query('COMMIT');
    console.log('✅ Final data seeding completed successfully!');
    console.log(`
📊 Seeded Data Summary:
- 📚 Exam Categories: 5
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
  seedFinalData()
    .then(() => {
      console.log('🎉 Database seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Database seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedFinalData };