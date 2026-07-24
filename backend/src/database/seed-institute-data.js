const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function seedInstituteData() {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Seeding institute data...');
    
    // Create sample institutes
    const institutes = [
      {
        name: 'Elite Coaching Center',
        code: 'elite2024',
        description: 'Premier coaching for JEE and NEET preparation',
        contact_email: 'admin@elitecoaching.com',
        contact_phone: '+91-9876543210',
        status: 'approved',
        seats_purchased: 100
      },
      {
        name: 'Success Academy',
        code: 'success2024',
        description: 'Comprehensive exam preparation institute',
        contact_email: 'info@successacademy.com',
        contact_phone: '+91-9876543211',
        status: 'approved',
        seats_purchased: 50
      },
      {
        name: 'Future Leaders Institute',
        code: 'future2024',
        description: 'Building tomorrow\'s leaders today',
        contact_email: 'contact@futureleaders.com',
        contact_phone: '+91-9876543212',
        status: 'pending',
        seats_purchased: 0
      }
    ];

    const instituteIds = [];
    for (const institute of institutes) {
      const result = await client.query(`
        INSERT INTO institutes (name, code, description, contact_email, contact_phone, status, seats_purchased, is_approved)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (code) DO UPDATE SET
          name = EXCLUDED.name,
          description = EXCLUDED.description,
          contact_email = EXCLUDED.contact_email,
          contact_phone = EXCLUDED.contact_phone,
          status = EXCLUDED.status,
          seats_purchased = EXCLUDED.seats_purchased,
          is_approved = EXCLUDED.status = 'approved'
        RETURNING id
      `, [
        institute.name, institute.code, institute.description,
        institute.contact_email, institute.contact_phone, institute.status,
        institute.seats_purchased, institute.status === 'approved'
      ]);
      instituteIds.push(result.rows[0].id);
    }

    console.log('✅ Created institutes:', instituteIds);

    // Create institute admin users
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const adminUsers = [
      {
        email: 'admin@elitecoaching.com',
        first_name: 'Rajesh',
        last_name: 'Kumar',
        institute_id: instituteIds[0],
        role: 'institute'
      },
      {
        email: 'admin@successacademy.com',
        first_name: 'Priya',
        last_name: 'Sharma',
        institute_id: instituteIds[1],
        role: 'institute'
      }
    ];

    const userIds = [];
    for (const user of adminUsers) {
      const result = await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, role, institute_id, is_verified, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, true, true)
        ON CONFLICT (email) DO UPDATE SET
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          institute_id = EXCLUDED.institute_id,
          role = EXCLUDED.role
        RETURNING id
      `, [user.email, hashedPassword, user.first_name, user.last_name, user.role, user.institute_id]);
      userIds.push(result.rows[0].id);
    }

    console.log('✅ Created admin users:', userIds);

    // Create batches for institutes
    const batches = [
      {
        institute_id: instituteIds[0],
        name: 'JEE 2025 Batch A',
        code: 'JEE25A',
        description: 'Morning batch for JEE preparation',
        capacity: 30,
        start_date: '2024-01-15',
        end_date: '2025-05-31',
        created_by: userIds[0]
      },
      {
        institute_id: instituteIds[0],
        name: 'NEET 2025 Batch B',
        code: 'NEET25B',
        description: 'Evening batch for NEET preparation',
        capacity: 25,
        start_date: '2024-01-15',
        end_date: '2025-05-31',
        created_by: userIds[0]
      },
      {
        institute_id: instituteIds[1],
        name: 'Foundation Batch 2024',
        code: 'FOUND24',
        description: 'Foundation course for class 11-12',
        capacity: 40,
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        created_by: userIds[1]
      }
    ];

    const batchIds = [];
    for (const batch of batches) {
      const result = await client.query(`
        INSERT INTO batches (institute_id, name, code, description, capacity, start_date, end_date, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (institute_id, code) DO UPDATE SET
          name = EXCLUDED.name,
          description = EXCLUDED.description,
          capacity = EXCLUDED.capacity
        RETURNING id
      `, [
        batch.institute_id, batch.name, batch.code, batch.description,
        batch.capacity, batch.start_date, batch.end_date, batch.created_by
      ]);
      batchIds.push(result.rows[0].id);
    }

    console.log('✅ Created batches:', batchIds);

    // Create sample students
    const students = [
      { first_name: 'Aarav', last_name: 'Patel', email: 'aarav.patel@student.com', phone: '+91-9876543220', institute_id: instituteIds[0], batch_id: batchIds[0], roll_number: 'JEE001' },
      { first_name: 'Diya', last_name: 'Singh', email: 'diya.singh@student.com', phone: '+91-9876543221', institute_id: instituteIds[0], batch_id: batchIds[0], roll_number: 'JEE002' },
      { first_name: 'Arjun', last_name: 'Reddy', email: 'arjun.reddy@student.com', phone: '+91-9876543222', institute_id: instituteIds[0], batch_id: batchIds[1], roll_number: 'NEET001' },
      { first_name: 'Kavya', last_name: 'Nair', email: 'kavya.nair@student.com', phone: '+91-9876543223', institute_id: instituteIds[1], batch_id: batchIds[2], roll_number: 'FOUND001' },
      { first_name: 'Rohit', last_name: 'Gupta', email: 'rohit.gupta@student.com', phone: '+91-9876543224', institute_id: instituteIds[1], batch_id: batchIds[2], roll_number: 'FOUND002' }
    ];

    const studentPassword = await bcrypt.hash('student123', 10);
    let studentCount = 0;

    for (const student of students) {
      // Create user account
      const userResult = await client.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, phone, role, institute_id, is_verified, is_active)
        VALUES ($1, $2, $3, $4, $5, 'student', $6, true, true)
        ON CONFLICT (email) DO UPDATE SET
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          phone = EXCLUDED.phone,
          institute_id = EXCLUDED.institute_id
        RETURNING id
      `, [student.email, studentPassword, student.first_name, student.last_name, student.phone, student.institute_id]);

      // Add to institute members
      await client.query(`
        INSERT INTO institute_members (institute_id, user_id, role, batch_id, roll_number, status)
        VALUES ($1, $2, 'student', $3, $4, 'active')
        ON CONFLICT (institute_id, user_id) DO UPDATE SET
          batch_id = EXCLUDED.batch_id,
          roll_number = EXCLUDED.roll_number,
          status = EXCLUDED.status
      `, [student.institute_id, userResult.rows[0].id, student.batch_id, student.roll_number]);

      studentCount++;
    }

    console.log(`✅ Created ${studentCount} students`);

    // Create sample announcements
    const announcements = [
      {
        institute_id: instituteIds[0],
        title: 'Welcome to New Academic Year 2024-25',
        content: 'We are excited to welcome all students to the new academic year. Classes will begin from January 15th, 2024.',
        scope: 'all',
        created_by: userIds[0]
      },
      {
        institute_id: instituteIds[0],
        title: 'JEE Mock Test Schedule',
        content: 'Monthly mock tests will be conducted every last Saturday of the month. First test on January 27th.',
        scope: 'batch',
        batch_ids: [batchIds[0]],
        created_by: userIds[0]
      }
    ];

    for (const announcement of announcements) {
      await client.query(`
        INSERT INTO announcements (institute_id, title, content, scope, batch_ids, created_by)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [
        announcement.institute_id, announcement.title, announcement.content,
        announcement.scope, announcement.batch_ids || [], announcement.created_by
      ]);
    }

    console.log('✅ Created sample announcements');

    // Update seat usage
    await client.query(`
      UPDATE institutes 
      SET seats_used = (
        SELECT COUNT(*) 
        FROM institute_members 
        WHERE institute_members.institute_id = institutes.id 
        AND role = 'student'
      )
    `);

    console.log('✅ Updated seat usage counts');
    console.log('🎉 Institute data seeding completed!');

    // Print login credentials
    console.log('\n📋 Login Credentials:');
    console.log('Institute Admin (Elite Coaching): admin@elitecoaching.com / admin123');
    console.log('Institute Admin (Success Academy): admin@successacademy.com / admin123');
    console.log('Student Example: aarav.patel@student.com / student123');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedInstituteData()
    .then(() => {
      console.log('✅ Seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedInstituteData };