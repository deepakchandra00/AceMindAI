const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function simpleSeed() {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Creating sample data...');

    // Get admin user ID
    const adminResult = await client.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
    let adminId = 1;
    
    if (adminResult.rows.length === 0) {
      // Create admin user
      const newAdmin = await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, user_type)
        VALUES ('admin@acemind.ai', 'admin123', 'Super', 'Admin', 'admin', true, 'direct')
        RETURNING id
      `);
      adminId = newAdmin.rows[0].id;
    } else {
      adminId = adminResult.rows[0].id;
    }

    // Create institutes
    const institutes = [];
    for (let i = 1; i <= 5; i++) {
      const result = await client.query(`
        INSERT INTO institutes (name, code, description)
        VALUES ($1, $2, $3)
        ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
        RETURNING id
      `, [`Institute ${i}`, `inst${i}`, `Description for Institute ${i}`]);
      institutes.push(result.rows[0].id);
    }

    // Create institute admins
    for (let i = 0; i < institutes.length; i++) {
      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_active, user_type)
        VALUES ($1, 'admin123', $2, $3, 'institute', $4, true, 'direct')
        ON CONFLICT (email) DO NOTHING
      `, [`admin${i+1}@institute.com`, `Admin`, `User${i+1}`, institutes[i]]);
    }

    // Create students
    for (let i = 1; i <= 50; i++) {
      // Direct students
      await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, user_type, subscription_type)
        VALUES ($1, 'student123', $2, $3, 'student', true, 'direct', $4)
        ON CONFLICT (email) DO NOTHING
      `, [`student${i}@test.com`, `Student`, `${i}`, i <= 20 ? 'pro' : 'free']);

      // Institute students
      if (i <= 30) {
        const instituteId = institutes[i % institutes.length];
        await client.query(`
          INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_active, user_type)
          VALUES ($1, 'student123', $2, $3, 'student', $4, true, 'institute_student')
          ON CONFLICT (email) DO NOTHING
        `, [`institute.student${i}@test.com`, `InstStudent`, `${i}`, instituteId]);
      }
    }

    // Create questions
    const subjects = ['History', 'Geography', 'Polity', 'Economics', 'Science'];
    for (let i = 1; i <= 100; i++) {
      const subject = subjects[i % subjects.length];
      await client.query(`
        INSERT INTO questions (
          question_text, question_type, options, correct_answer, explanation,
          difficulty_level, subject, topic, source, is_active, created_by
        ) VALUES ($1, 'mcq', $2, 'A', $3, $4, $5, $6, 'Seed Data', true, $7)
        ON CONFLICT DO NOTHING
      `, [
        `Sample question ${i} about ${subject}?`,
        JSON.stringify(['Option A', 'Option B', 'Option C', 'Option D']),
        `This is the explanation for question ${i} about ${subject}.`,
        (i % 5) + 1,
        subject,
        subject,
        adminId
      ]);
    }

    // Create tests
    for (let i = 1; i <= 20; i++) {
      const instituteId = i > 15 ? institutes[i % institutes.length] : null;
      await client.query(`
        INSERT INTO tests (
          title, description, test_type, duration_minutes, total_questions,
          institute_id, access_type, created_by, is_active
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
      `, [
        `Test ${i}`,
        `Description for test ${i}`,
        ['mock', 'practice', 'live'][i % 3],
        [60, 90, 120][i % 3],
        [25, 50, 75][i % 3],
        instituteId,
        instituteId ? 'institute' : 'global',
        adminId
      ]);
    }

    // Create daily cards
    for (let i = 1; i <= 15; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      await client.query(`
        INSERT INTO daily_cards (
          date, category, title, body, status, lang, created_by
        ) VALUES ($1, $2, $3, $4, 'published', 'en', $5)
      `, [
        date.toISOString().split('T')[0],
        ['Current Affairs', 'History', 'Science'][i % 3],
        `Daily Card ${i}`,
        `Content for daily card ${i}. This contains important information for exam preparation.`,
        adminId
      ]);
    }

    console.log('✅ Sample data created successfully!');
    
    // Show summary
    const counts = await client.query(`
      SELECT 'Users' as type, COUNT(*) as count FROM users
      UNION ALL SELECT 'Institutes', COUNT(*) FROM institutes
      UNION ALL SELECT 'Questions', COUNT(*) FROM questions
      UNION ALL SELECT 'Tests', COUNT(*) FROM tests
      UNION ALL SELECT 'Daily Cards', COUNT(*) FROM daily_cards
    `);
    
    console.log('\n📊 Data Summary:');
    counts.rows.forEach(row => console.log(`   ${row.type}: ${row.count}`));
    
    console.log('\n🔑 Test Credentials:');
    console.log('   Admin: admin@acemind.ai / admin123');
    console.log('   Institute: admin1@institute.com / admin123');
    console.log('   Student: student1@test.com / student123');
    console.log('   Institute Student: institute.student1@test.com / student123');
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  simpleSeed()
    .then(() => {
      console.log('🎉 Seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { simpleSeed };