const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const subjects = ['Mathematics', 'General Knowledge', 'English', 'Reasoning', 'Current Affairs', 'Science', 'History', 'Geography', 'Economics', 'Polity'];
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

const generateUsers = async () => {
  const users = [];
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  // Admin users
  users.push({
    name: 'Admin User',
    email: 'admin@acemind.ai',
    password: hashedPassword,
    role: 'admin',
    is_active: true
  });

  // Institute users
  for (let i = 1; i <= 10; i++) {
    users.push({
      name: `Institute Admin ${i}`,
      email: `institute${i}@example.com`,
      password: hashedPassword,
      role: 'institute',
      is_active: true,
      phone: `+91${9000000000 + i}`,
      location: `City ${i}`
    });
  }

  // Student users
  for (let i = 1; i <= 100; i++) {
    users.push({
      name: `Student ${i}`,
      email: `student${i}@example.com`,
      password: hashedPassword,
      role: 'student',
      is_active: true,
      phone: `+91${8000000000 + i}`,
      location: `Location ${i % 20 + 1}`,
      institute_id: i <= 50 ? (i % 5) + 2 : null // First 50 students belong to institutes
    });
  }

  return users;
};

const generateInstitutes = () => {
  const institutes = [];
  for (let i = 1; i <= 10; i++) {
    institutes.push({
      name: `Excellence Institute ${i}`,
      description: `Leading coaching institute for competitive exams in region ${i}`,
      address: `Address ${i}, City ${i}`,
      phone: `+91${9100000000 + i}`,
      email: `contact@institute${i}.com`,
      website: `https://institute${i}.com`,
      is_approved: true
    });
  }
  return institutes;
};

const generateQuestions = () => {
  const questions = [];
  for (let i = 0; i < 1000; i++) {
    const subject = subjects[Math.floor(Math.random() * subjects.length)];
    const examType = examTypes[Math.floor(Math.random() * examTypes.length)];
    const difficulty = difficulties[Math.floor(Math.random() * difficulties.length)];
    const questionText = sampleQuestions[Math.floor(Math.random() * sampleQuestions.length)] + ` (${subject} - ${i})`;
    
    questions.push({
      question_text: questionText,
      option_a: 'Option A',
      option_b: 'Option B',
      option_c: 'Option C',
      option_d: 'Option D',
      correct_answer: ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)],
      explanation: `This is the explanation for question ${i + 1}`,
      subject,
      exam_type: examType,
      difficulty,
      year: 2020 + (i % 4),
      source: 'Generated',
      embedding: JSON.stringify(Array(384).fill(0).map(() => Math.random() - 0.5))
    });
  }
  return questions;
};

const generateTests = () => {
  const tests = [];
  for (let i = 1; i <= 50; i++) {
    tests.push({
      title: `Practice Test ${i}`,
      description: `Comprehensive practice test covering multiple subjects - Test ${i}`,
      subject: subjects[Math.floor(Math.random() * subjects.length)],
      exam_type: examTypes[Math.floor(Math.random() * examTypes.length)],
      duration: [30, 60, 90, 120][Math.floor(Math.random() * 4)],
      total_questions: [25, 50, 75, 100][Math.floor(Math.random() * 4)],
      difficulty: difficulties[Math.floor(Math.random() * difficulties.length)],
      is_active: true,
      created_by: Math.floor(Math.random() * 10) + 2 // Institute users
    });
  }
  return tests;
};

const generateMicroCourses = () => {
  const courses = [];
  const courseTopics = [
    'Mathematics Fundamentals',
    'English Grammar Mastery',
    'General Knowledge Essentials',
    'Logical Reasoning Techniques',
    'Current Affairs Updates',
    'Science Concepts',
    'History Timeline',
    'Geography Basics',
    'Economics Principles',
    'Political Science Overview'
  ];

  courseTopics.forEach((topic, i) => {
    courses.push({
      title: topic,
      description: `Complete course on ${topic} with video lessons and practice questions`,
      subject: subjects[i % subjects.length],
      difficulty: difficulties[i % difficulties.length],
      estimated_duration: (i % 5 + 1) * 60, // 60-300 minutes
      total_lessons: (i % 10 + 1) * 5, // 5-50 lessons
      is_published: true,
      created_by: 1
    });
  });

  return courses;
};

const generateInterviewSessions = () => {
  const sessions = [];
  const jobRoles = ['Software Engineer', 'Data Analyst', 'Product Manager', 'Marketing Executive', 'HR Specialist'];
  
  for (let i = 1; i <= 30; i++) {
    sessions.push({
      user_id: (i % 100) + 12, // Student users
      job_role: jobRoles[Math.floor(Math.random() * jobRoles.length)],
      difficulty: difficulties[Math.floor(Math.random() * difficulties.length)],
      duration: Math.floor(Math.random() * 30) + 15, // 15-45 minutes
      questions_asked: Math.floor(Math.random() * 10) + 5, // 5-15 questions
      overall_score: Math.floor(Math.random() * 40) + 60, // 60-100 score
      feedback: `Good performance in session ${i}. Areas for improvement: communication skills.`,
      status: 'completed'
    });
  }
  return sessions;
};

const generateBadges = () => {
  return [
    { name: 'First Test', description: 'Complete your first test', icon: '🎯', points: 10 },
    { name: 'Week Warrior', description: '7-day study streak', icon: '🔥', points: 50 },
    { name: 'Quiz Master', description: 'Score 90%+ in 5 tests', icon: '🏆', points: 100 },
    { name: 'Knowledge Seeker', description: 'Complete 10 micro courses', icon: '📚', points: 75 },
    { name: 'Interview Pro', description: 'Complete 5 interview sessions', icon: '💼', points: 80 },
    { name: 'Daily Learner', description: 'Access daily content for 30 days', icon: '📅', points: 60 },
    { name: 'Top Performer', description: 'Rank in top 10', icon: '⭐', points: 150 },
    { name: 'Consistency King', description: '30-day study streak', icon: '👑', points: 200 }
  ];
};

const generateUserBadges = (userCount, badgeCount) => {
  const userBadges = [];
  for (let userId = 12; userId <= userCount + 11; userId++) {
    const numBadges = Math.floor(Math.random() * 4) + 1; // 1-4 badges per user
    const earnedBadges = new Set();
    
    for (let i = 0; i < numBadges; i++) {
      let badgeId;
      do {
        badgeId = Math.floor(Math.random() * badgeCount) + 1;
      } while (earnedBadges.has(badgeId));
      
      earnedBadges.add(badgeId);
      userBadges.push({
        user_id: userId,
        badge_id: badgeId,
        earned_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) // Random date in last 30 days
      });
    }
  }
  return userBadges;
};

const generateStudyEvents = () => {
  const events = [];
  const eventTypes = ['Study Session', 'Mock Test', 'Revision', 'Group Study', 'Interview Prep'];
  
  for (let i = 1; i <= 200; i++) {
    const userId = (i % 100) + 12; // Student users
    const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
    
    events.push({
      user_id: userId,
      title: `${eventType} ${i}`,
      description: `Scheduled ${eventType.toLowerCase()} session`,
      subject: subjects[Math.floor(Math.random() * subjects.length)],
      scheduled_date: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000), // Random future date
      duration: Math.floor(Math.random() * 120) + 30, // 30-150 minutes
      status: ['scheduled', 'completed', 'cancelled'][Math.floor(Math.random() * 3)],
      reminder_sent: Math.random() > 0.5
    });
  }
  return events;
};

const seedDatabase = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    console.log('🌱 Starting production data seeding...');
    
    // Clear existing data
    console.log('🧹 Clearing existing data...');
    const tables = ['user_badges', 'badges', 'study_calendar_events', 'interview_sessions', 'micro_course_lessons', 'micro_courses', 'test_attempts', 'test_questions', 'tests', 'questions', 'users', 'institutes'];
    
    for (const table of tables) {
      try {
        await client.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE`);
        console.log(`✅ Cleared ${table}`);
      } catch (error) {
        if (error.code === '42P01') {
          console.log(`⚠️  Table ${table} does not exist, skipping...`);
        } else {
          throw error;
        }
      }
    }
    
    // Seed institutes
    console.log('🏢 Seeding institutes...');
    const institutes = generateInstitutes();
    for (const institute of institutes) {
      await client.query(`
        INSERT INTO institutes (name, description, address, phone, email, website, is_approved)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [institute.name, institute.description, institute.address, institute.phone, institute.email, institute.website, institute.is_approved]);
    }
    
    // Seed users
    console.log('👥 Seeding users...');
    const users = await generateUsers();
    for (const user of users) {
      await client.query(`
        INSERT INTO users (name, email, password, role, is_active, phone, location, institute_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [user.name, user.email, user.password, user.role, user.is_active, user.phone, user.location, user.institute_id]);
    }
    
    // Seed questions
    console.log('❓ Seeding questions...');
    const questions = generateQuestions();
    for (const question of questions) {
      await client.query(`
        INSERT INTO questions (question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, subject, exam_type, difficulty, year, source, embedding)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      `, [question.question_text, question.option_a, question.option_b, question.option_c, question.option_d, question.correct_answer, question.explanation, question.subject, question.exam_type, question.difficulty, question.year, question.source, question.embedding]);
    }
    
    // Seed tests
    console.log('📝 Seeding tests...');
    const tests = generateTests();
    for (const test of tests) {
      const result = await client.query(`
        INSERT INTO tests (title, description, subject, exam_type, duration, total_questions, difficulty, is_active, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
      `, [test.title, test.description, test.subject, test.exam_type, test.duration, test.total_questions, test.difficulty, test.is_active, test.created_by]);
      
      // Add random questions to each test
      const testId = result.rows[0].id;
      const questionIds = await client.query('SELECT id FROM questions ORDER BY RANDOM() LIMIT $1', [test.total_questions]);
      
      for (let i = 0; i < questionIds.rows.length; i++) {
        await client.query(`
          INSERT INTO test_questions (test_id, question_id, question_order)
          VALUES ($1, $2, $3)
        `, [testId, questionIds.rows[i].id, i + 1]);
      }
    }
    
    // Seed micro courses
    console.log('🎓 Seeding micro courses...');
    const courses = generateMicroCourses();
    for (const course of courses) {
      const result = await client.query(`
        INSERT INTO micro_courses (title, description, subject, difficulty, estimated_duration, total_lessons, is_published, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id
      `, [course.title, course.description, course.subject, course.difficulty, course.estimated_duration, course.total_lessons, course.is_published, course.created_by]);
      
      // Add lessons to each course
      const courseId = result.rows[0].id;
      for (let i = 1; i <= course.total_lessons; i++) {
        await client.query(`
          INSERT INTO micro_course_lessons (course_id, title, content, video_url, duration, lesson_order)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [courseId, `Lesson ${i}: ${course.title}`, `Content for lesson ${i}`, `https://example.com/video${i}`, Math.floor(Math.random() * 20) + 5, i]);
      }
    }
    
    // Seed interview sessions
    console.log('💼 Seeding interview sessions...');
    const sessions = generateInterviewSessions();
    for (const session of sessions) {
      await client.query(`
        INSERT INTO interview_sessions (user_id, job_role, difficulty, duration, questions_asked, overall_score, feedback, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [session.user_id, session.job_role, session.difficulty, session.duration, session.questions_asked, session.overall_score, session.feedback, session.status]);
    }
    
    // Seed badges
    console.log('🏆 Seeding badges...');
    const badges = generateBadges();
    for (const badge of badges) {
      await client.query(`
        INSERT INTO badges (name, description, icon, points)
        VALUES ($1, $2, $3, $4)
      `, [badge.name, badge.description, badge.icon, badge.points]);
    }
    
    // Seed user badges
    console.log('🎖️ Seeding user badges...');
    const userBadges = generateUserBadges(100, badges.length);
    for (const userBadge of userBadges) {
      await client.query(`
        INSERT INTO user_badges (user_id, badge_id, earned_at)
        VALUES ($1, $2, $3)
      `, [userBadge.user_id, userBadge.badge_id, userBadge.earned_at]);
    }
    
    // Seed study calendar events
    console.log('📅 Seeding study calendar events...');
    const events = generateStudyEvents();
    for (const event of events) {
      await client.query(`
        INSERT INTO study_calendar_events (user_id, title, description, subject, scheduled_date, duration, status, reminder_sent)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [event.user_id, event.title, event.description, event.subject, event.scheduled_date, event.duration, event.status, event.reminder_sent]);
    }
    
    // Generate test attempts for realistic data
    console.log('📊 Seeding test attempts...');
    for (let i = 1; i <= 500; i++) {
      const userId = (i % 100) + 12; // Student users
      const testId = (i % 50) + 1;
      const score = Math.floor(Math.random() * 40) + 60; // 60-100 score
      
      await client.query(`
        INSERT INTO test_attempts (user_id, test_id, score, time_taken, completed_at, status)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [userId, testId, score, Math.floor(Math.random() * 60) + 30, new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), 'completed']);
    }
    
    // Update user statistics
    console.log('📈 Updating user statistics...');
    await client.query(`
      UPDATE users SET 
        total_points = COALESCE((
          SELECT SUM(b.points) 
          FROM user_badges ub 
          JOIN badges b ON ub.badge_id = b.id 
          WHERE ub.user_id = users.id
        ), 0) + (
          SELECT COUNT(*) * 10 
          FROM test_attempts ta 
          WHERE ta.user_id = users.id AND ta.status = 'completed'
        ),
        tests_completed = (
          SELECT COUNT(*) 
          FROM test_attempts ta 
          WHERE ta.user_id = users.id AND ta.status = 'completed'
        ),
        current_streak = FLOOR(RANDOM() * 30) + 1,
        longest_streak = FLOOR(RANDOM() * 60) + 1
      WHERE role = 'student'
    `);
    
    await client.query('COMMIT');
    console.log('✅ Production data seeding completed successfully!');
    console.log(`
📊 Seeded Data Summary:
- 🏢 Institutes: 10
- 👥 Users: 111 (1 admin, 10 institutes, 100 students)
- ❓ Questions: 1,000
- 📝 Tests: 50
- 🎓 Micro Courses: 10
- 💼 Interview Sessions: 30
- 🏆 Badges: 8
- 🎖️ User Badges: ~200
- 📅 Study Events: 200
- 📊 Test Attempts: 500
    `);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    client.release();
  }
};

// Run seeding if called directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Database seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Database seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };