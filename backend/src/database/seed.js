const bcrypt = require('bcryptjs');
const db = require('../config/database');

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Seed exam categories
    const examCategories = [
      { name: 'UPSC Civil Services', code: 'UPSC', description: 'Union Public Service Commission Civil Services Examination' },
      { name: 'SSC Combined Graduate Level', code: 'SSC_CGL', description: 'Staff Selection Commission Combined Graduate Level' },
      { name: 'Banking Exams', code: 'BANKING', description: 'Various Banking Sector Examinations' },
      { name: 'IIT-JEE', code: 'IIT_JEE', description: 'Indian Institute of Technology Joint Entrance Examination' },
      { name: 'NEET', code: 'NEET', description: 'National Eligibility cum Entrance Test' },
      { name: 'AIIMS', code: 'AIIMS', description: 'All India Institute of Medical Sciences' },
      { name: 'CAT', code: 'CAT', description: 'Common Admission Test' },
      { name: 'State PSC', code: 'STATE_PSC', description: 'State Public Service Commission Exams' }
    ];

    for (const category of examCategories) {
      await db.query(
        `INSERT INTO exam_categories (name, code, description) 
         VALUES ($1, $2, $3) 
         ON CONFLICT (code) DO NOTHING`,
        [category.name, category.code, category.description]
      );
    }

    console.log('✅ Exam categories seeded');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    await db.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (email) DO NOTHING`,
      ['admin@acemind.ai', adminPassword, 'Admin', 'User', 'admin', true, true]
    );

    console.log('✅ Admin user created (email: admin@acemind.ai, password: admin123)');

    // Create sample institute
    const instituteResult = await db.query(
      `INSERT INTO institutes (name, code, description, contact_email, is_approved, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [
        'Demo Institute',
        'DEMO_INST',
        'A demo institute for testing purposes',
        'demo@institute.com',
        true,
        true
      ]
    );

    const instituteId = instituteResult.rows[0]?.id;

    if (instituteId) {
      // Create institute admin
      const instituteAdminPassword = await bcrypt.hash('institute123', 12);
      await db.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_verified, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (email) DO NOTHING`,
        ['institute@demo.com', instituteAdminPassword, 'Institute', 'Admin', 'institute', instituteId, true, true]
      );

      // Create sample student
      const studentPassword = await bcrypt.hash('student123', 12);
      await db.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_verified, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (email) DO NOTHING`,
        ['student@demo.com', studentPassword, 'Demo', 'Student', 'student', instituteId, true, true]
      );

      console.log('✅ Sample users created:');
      console.log('   Institute Admin: institute@demo.com / institute123');
      console.log('   Student: student@demo.com / student123');
    }

    // Seed sample questions
    const upscCategoryResult = await db.query(
      'SELECT id FROM exam_categories WHERE code = $1',
      ['UPSC']
    );

    if (upscCategoryResult.rows.length > 0) {
      const categoryId = upscCategoryResult.rows[0].id;

      const sampleQuestions = [
        {
          question: 'Which of the following is the largest planet in our solar system?',
          options: ['Earth', 'Jupiter', 'Saturn', 'Neptune'],
          correct: 'B',
          explanation: 'Jupiter is the largest planet in our solar system with a mass greater than all other planets combined.',
          difficulty: 2,
          subject: 'General Science',
          topic: 'Astronomy'
        },
        {
          question: 'The Indian Constitution was adopted on which date?',
          options: ['26 January 1950', '26 November 1949', '15 August 1947', '2 October 1947'],
          correct: 'B',
          explanation: 'The Indian Constitution was adopted by the Constituent Assembly on 26 November 1949 and came into effect on 26 January 1950.',
          difficulty: 3,
          subject: 'Indian Polity',
          topic: 'Constitution'
        },
        {
          question: 'Which river is known as the "Ganga of the South"?',
          options: ['Krishna', 'Godavari', 'Cauvery', 'Tungabhadra'],
          correct: 'B',
          explanation: 'The Godavari river is often called the "Ganga of the South" due to its length and cultural significance.',
          difficulty: 2,
          subject: 'Geography',
          topic: 'Indian Rivers'
        }
      ];

      for (const q of sampleQuestions) {
        await db.query(
          `INSERT INTO questions (
            question_text, question_type, options, correct_answer, explanation,
            difficulty_level, exam_category_id, subject, topic, is_active
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            q.question,
            'mcq',
            JSON.stringify(q.options),
            q.correct,
            q.explanation,
            q.difficulty,
            categoryId,
            q.subject,
            q.topic,
            true
          ]
        );
      }

      console.log('✅ Sample questions seeded');
    }

    // Seed daily content
    const dailyContent = [
      {
        title: 'Current Affairs: Space Mission Updates',
        content: 'Recent developments in India\'s space program including successful satellite launches and upcoming missions to Mars and Moon.',
        type: 'news',
        category: 'Current Affairs'
      },
      {
        title: 'Quick Concept: Photosynthesis',
        content: 'Photosynthesis is the process by which plants convert sunlight, carbon dioxide, and water into glucose and oxygen. Formula: 6CO₂ + 6H₂O + light energy → C₆H₁₂O₆ + 6O₂',
        type: 'concept',
        category: 'Biology'
      },
      {
        title: 'Study Tip: Memory Techniques',
        content: 'Use the acronym method to remember lists. For example, "Roy G. Biv" for rainbow colors: Red, Orange, Yellow, Green, Blue, Indigo, Violet.',
        type: 'tip',
        category: 'Study Tips'
      }
    ];

    for (const content of dailyContent) {
      await db.query(
        `INSERT INTO daily_content (title, content, content_type, category, publish_date)
         VALUES ($1, $2, $3, $4, CURRENT_DATE)`,
        [content.title, content.content, content.type, content.category]
      );
    }

    console.log('✅ Daily content seeded');

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   - 8 exam categories created');
    console.log('   - Admin user: admin@acemind.ai / admin123');
    console.log('   - Institute admin: institute@demo.com / institute123');
    console.log('   - Student: student@demo.com / student123');
    console.log('   - 3 sample questions added');
    console.log('   - 3 daily content items added');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

seedDatabase();