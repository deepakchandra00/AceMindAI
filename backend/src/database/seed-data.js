const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function seedDatabase() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    console.log('🌱 Starting database seeding...');

    // Clear existing data (skip if tables don't exist)
    try {
      await client.query('TRUNCATE users, institutes, questions, tests, daily_cards CASCADE');
    } catch (e) {
      console.log('Some tables may not exist yet, continuing...');
    }
    
    // Create Super Admin
    const hashedPassword = 'admin123'; // In production, use proper hashing
    await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, user_type)
      VALUES ('admin@acemind.ai', $1, 'Super', 'Admin', 'admin', true, 'direct')
    `, [hashedPassword]);

    // Create Institutes
    const institutes = [
      { name: 'Elite IAS Academy', email: 'contact@eliteias.com', phone: '+91-9876543210', address: 'Delhi', city: 'New Delhi' },
      { name: 'Success Point Coaching', email: 'info@successpoint.com', phone: '+91-9876543211', address: 'Mumbai', city: 'Mumbai' },
      { name: 'Brilliant Minds Institute', email: 'admin@brilliantminds.com', phone: '+91-9876543212', address: 'Bangalore', city: 'Bangalore' },
      { name: 'Career Launcher Academy', email: 'support@careerlauncher.com', phone: '+91-9876543213', address: 'Chennai', city: 'Chennai' },
      { name: 'Toppers Academy', email: 'hello@toppersacademy.com', phone: '+91-9876543214', address: 'Pune', city: 'Pune' }
    ];

    const instituteIds = [];
    for (const institute of institutes) {
      const result = await client.query(`
        INSERT INTO institutes (name, code, description)
        VALUES ($1, $2, $3)
        RETURNING id
      `, [institute.name, institute.name.replace(/\s+/g, '').toLowerCase().substring(0, 10), `Located in ${institute.city}, contact: ${institute.email}`]);
      instituteIds.push(result.rows[0].id);
    }

    // Create Institute Admins
    const instituteAdmins = [
      { email: 'admin@eliteias.com', name: 'Rajesh Kumar', institute_id: instituteIds[0] },
      { email: 'admin@successpoint.com', name: 'Priya Sharma', institute_id: instituteIds[1] },
      { email: 'admin@brilliantminds.com', name: 'Amit Singh', institute_id: instituteIds[2] },
      { email: 'admin@careerlauncher.com', name: 'Sunita Patel', institute_id: instituteIds[3] },
      { email: 'admin@toppersacademy.com', name: 'Vikram Gupta', institute_id: instituteIds[4] }
    ];

    for (const admin of instituteAdmins) {
      const [firstName, lastName] = admin.name.split(' ');
      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_active, user_type)
        VALUES ($1, $2, $3, $4, 'institute', $5, true, 'direct')
      `, [admin.email, hashedPassword, firstName, lastName, admin.institute_id]);
    }

    // Create Direct Students (50 students)
    const directStudents = [];
    const firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
                       'Ananya', 'Diya', 'Aadhya', 'Kavya', 'Anika', 'Riya', 'Navya', 'Sara', 'Myra', 'Pari',
                       'Rohan', 'Aryan', 'Karan', 'Harsh', 'Dev', 'Yash', 'Rudra', 'Shaurya', 'Atharv', 'Kabir',
                       'Priya', 'Shreya', 'Pooja', 'Neha', 'Sakshi', 'Divya', 'Kritika', 'Simran', 'Tanvi', 'Rhea'];
    const lastNames = ['Sharma', 'Patel', 'Singh', 'Kumar', 'Gupta', 'Agarwal', 'Jain', 'Verma', 'Yadav', 'Mishra'];

    for (let i = 0; i < 50; i++) {
      const firstName = firstNames[i % firstNames.length];
      const lastName = lastNames[i % lastNames.length];
      const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@student.com`;
      
      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, user_type, subscription_type)
        VALUES ($1, $2, $3, $4, 'student', true, 'direct', $5)
      `, [email, hashedPassword, firstName, lastName, i < 20 ? 'pro' : 'free']);
    }

    // Create Institute Students (100 students across institutes)
    for (let i = 0; i < 100; i++) {
      const firstName = firstNames[i % firstNames.length];
      const lastName = lastNames[i % lastNames.length];
      const email = `institute.${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@student.com`;
      const instituteId = instituteIds[i % instituteIds.length];
      
      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_active, user_type, subscription_type)
        VALUES ($1, $2, $3, $4, 'student', $5, true, 'institute_student', 'pro')
      `, [email, hashedPassword, firstName, lastName, instituteId]);
    }

    // Create Questions (200 questions)
    const subjects = ['History', 'Geography', 'Polity', 'Economics', 'Science', 'Mathematics', 'English', 'Current Affairs'];
    const questionTypes = ['mcq'];
    const difficulties = [1, 2, 3, 4, 5];

    const sampleQuestions = [
      {
        text: "Who was the first President of India?",
        options: ["Dr. Rajendra Prasad", "Jawaharlal Nehru", "Mahatma Gandhi", "Sardar Patel"],
        correct: "A",
        explanation: "Dr. Rajendra Prasad was the first President of India, serving from 1950 to 1962."
      },
      {
        text: "Which is the longest river in India?",
        options: ["Yamuna", "Ganga", "Godavari", "Krishna"],
        correct: "B",
        explanation: "The Ganga is the longest river in India, flowing for about 2,525 km."
      },
      {
        text: "The Indian Constitution was adopted on which date?",
        options: ["26 January 1950", "15 August 1947", "26 November 1949", "2 October 1948"],
        correct: "C",
        explanation: "The Indian Constitution was adopted on 26 November 1949 and came into effect on 26 January 1950."
      },
      {
        text: "Which article of the Indian Constitution deals with Right to Education?",
        options: ["Article 19", "Article 21A", "Article 25", "Article 32"],
        correct: "B",
        explanation: "Article 21A deals with the Right to Education, making education a fundamental right for children aged 6-14 years."
      },
      {
        text: "What is the capital of Arunachal Pradesh?",
        options: ["Itanagar", "Dispur", "Imphal", "Kohima"],
        correct: "A",
        explanation: "Itanagar is the capital of Arunachal Pradesh."
      }
    ];

    for (let i = 0; i < 200; i++) {
      const question = sampleQuestions[i % sampleQuestions.length];
      const subject = subjects[i % subjects.length];
      const difficulty = difficulties[i % difficulties.length];
      const questionType = questionTypes[i % questionTypes.length];
      
      await client.query(`
        INSERT INTO questions (
          question_text, question_type, options, correct_answer, explanation,
          difficulty_level, subject, topic, source, is_active
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
      `, [
        `${question.text} (${subject} - Level ${difficulty})`,
        questionType,
        JSON.stringify(question.options),
        question.correct,
        question.explanation,
        difficulty,
        subject,
        subject,
        'Seed Data'
      ]);
    }

    // Create Tests (50 tests)
    const testTitles = [
      'UPSC Prelims Mock Test', 'SSC CGL Practice Test', 'Banking Awareness Quiz',
      'Current Affairs Weekly Test', 'History Chapter Test', 'Geography Mock Exam',
      'Polity and Constitution Test', 'Economics Fundamentals Quiz', 'Science and Technology Test',
      'Mathematics Aptitude Test', 'English Comprehension Test', 'General Knowledge Quiz'
    ];

    for (let i = 0; i < 50; i++) {
      const title = `${testTitles[i % testTitles.length]} ${Math.floor(i/testTitles.length) + 1}`;
      const instituteId = i < 30 ? null : instituteIds[i % instituteIds.length]; // 30 global, 20 institute tests
      
      await client.query(`
        INSERT INTO tests (
          title, description, test_type, duration_minutes, total_questions,
          institute_id, access_type, created_by, is_active
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 1, true)
      `, [
        title,
        `Comprehensive test covering multiple topics in ${subjects[i % subjects.length]}`,
        i % 3 === 0 ? 'mock' : i % 3 === 1 ? 'practice' : 'live',
        [60, 90, 120, 180][i % 4],
        [25, 50, 75, 100][i % 4],
        instituteId,
        instituteId ? 'institute' : 'global'
      ]);
    }

    // Create Daily Cards (30 cards)
    const cardCategories = ['Current Affairs', 'History Facts', 'Geography Insights', 'Science Updates', 'Economic News'];
    const cardTitles = [
      'India\'s GDP Growth Rate', 'New Archaeological Discovery', 'Climate Change Impact',
      'Space Mission Update', 'Constitutional Amendment', 'Trade Agreement News',
      'Scientific Breakthrough', 'Cultural Heritage Site', 'Environmental Policy',
      'Technology Innovation', 'Educational Reform', 'Healthcare Initiative'
    ];

    for (let i = 0; i < 30; i++) {
      const category = cardCategories[i % cardCategories.length];
      const title = `${cardTitles[i % cardTitles.length]} - ${new Date().getFullYear()}`;
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      await client.query(`
        INSERT INTO daily_cards (
          date, category, title, body, status, lang, created_by
        ) VALUES ($1, $2, $3, $4, 'published', 'en', 1)
      `, [
        date.toISOString().split('T')[0],
        category,
        title,
        `This is a comprehensive overview of ${title.toLowerCase()}. It covers the latest developments, key insights, and important implications for competitive exam preparation. Students should focus on understanding the core concepts and their practical applications.`,
      ]);
    }

    // Create Homework Assignments (20 assignments)
    for (let i = 0; i < 20; i++) {
      const instituteId = instituteIds[i % instituteIds.length];
      const subject = subjects[i % subjects.length];
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (i % 7) + 1); // Due in 1-7 days
      
      await client.query(`
        INSERT INTO homework_assignments (
          title, description, subject, topic, due_date, notes,
          institute_id, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 1)
      `, [
        `${subject} Assignment ${i + 1}`,
        `Complete practice questions on ${subject} covering important topics for upcoming exams.`,
        subject,
        subject,
        dueDate,
        'Please complete all questions and submit before the due date. Focus on understanding concepts rather than memorizing.',
        instituteId,
      ]);
    }

    // Create Study Groups (15 groups)
    const groupNames = [
      'UPSC Aspirants 2024', 'SSC CGL Preparation', 'Banking Exam Warriors',
      'Current Affairs Discussion', 'History Enthusiasts', 'Geography Explorers',
      'Polity and Law Group', 'Economics Study Circle', 'Science and Tech Hub',
      'Mathematics Problem Solvers', 'English Mastery Group', 'Mock Test Champions'
    ];

    for (let i = 0; i < 15; i++) {
      const isPublic = i < 10; // 10 public, 5 private groups
      const instituteId = isPublic ? null : instituteIds[i % instituteIds.length];
      
      await client.query(`
        INSERT INTO study_groups (
          name, description, group_type, max_members, institute_id, created_by, is_active
        ) VALUES ($1, $2, $3, $4, $5, 1, true)
      `, [
        groupNames[i % groupNames.length],
        `A dedicated study group for ${groupNames[i % groupNames.length].toLowerCase()} where members can discuss topics, share resources, and prepare together.`,
        isPublic ? 'public' : 'private',
        [50, 100, 150, 200][i % 4],
        instituteId
      ]);
    }

    await client.query('COMMIT');
    console.log('✅ Database seeding completed successfully!');
    
    // Print summary
    const summary = await client.query(`
      SELECT 
        'Users' as entity, COUNT(*) as count FROM users
      UNION ALL
      SELECT 'Institutes', COUNT(*) FROM institutes
      UNION ALL
      SELECT 'Questions', COUNT(*) FROM questions
      UNION ALL
      SELECT 'Tests', COUNT(*) FROM tests
      UNION ALL
      SELECT 'Daily Cards', COUNT(*) FROM daily_cards
      UNION ALL
      SELECT 'Homework', COUNT(*) FROM homework_assignments
      UNION ALL
      SELECT 'Study Groups', COUNT(*) FROM study_groups
    `);
    
    console.log('\n📊 Seeding Summary:');
    summary.rows.forEach(row => {
      console.log(`   ${row.entity}: ${row.count}`);
    });
    
    console.log('\n🔑 Login Credentials:');
    console.log('   Super Admin: admin@acemind.ai / admin123');
    console.log('   Institute Admin: admin@eliteias.com / admin123');
    console.log('   Student: aarav.sharma0@student.com / admin123');
    console.log('   Institute Student: institute.aarav.sharma0@student.com / admin123');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Seeding process completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding process failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };