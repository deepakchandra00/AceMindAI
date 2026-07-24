const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create languages
  const languages = await Promise.all([
    prisma.language.upsert({
      where: { code: 'en' },
      update: {},
      create: { code: 'en', name: 'English' }
    }),
    prisma.language.upsert({
      where: { code: 'hi' },
      update: {},
      create: { code: 'hi', name: 'Hindi' }
    })
  ]);

  console.log('✅ Languages created');

  // Create super admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@acemind.ai' },
    update: {},
    create: {
      email: 'admin@acemind.ai',
      name: 'Super Admin',
      passwordHash: adminPassword,
      role: 'SUPER_ADMIN',
      profile: {
        create: {
          bio: 'System Administrator',
          languageId: languages[0].id,
          preferences: {
            theme: 'light',
            notifications: true
          }
        }
      }
    },
    include: { profile: true }
  });

  console.log('✅ Super Admin created');

  // Create sample exams
  const exams = await Promise.all([
    prisma.exam.upsert({
      where: { slug: 'upsc-prelims' },
      update: {},
      create: {
        name: 'UPSC Civil Services Preliminary Examination',
        slug: 'upsc-prelims',
        category: 'UPSC',
        description: 'The preliminary examination for UPSC Civil Services',
        syllabus: {
          subjects: ['History', 'Geography', 'Polity', 'Economics', 'Environment', 'Current Affairs'],
          pattern: 'Two papers of 200 marks each',
          duration: '2 hours per paper'
        },
        createdById: superAdmin.id
      }
    }),
    prisma.exam.upsert({
      where: { slug: 'ssc-cgl' },
      update: {},
      create: {
        name: 'SSC Combined Graduate Level Examination',
        slug: 'ssc-cgl',
        category: 'SSC',
        description: 'Combined Graduate Level Examination conducted by SSC',
        syllabus: {
          subjects: ['General Intelligence', 'General Awareness', 'Quantitative Aptitude', 'English Comprehension'],
          pattern: 'Four tiers of examination',
          duration: 'Varies by tier'
        },
        createdById: superAdmin.id
      }
    }),
    prisma.exam.upsert({
      where: { slug: 'iit-jee-main' },
      update: {},
      create: {
        name: 'JEE Main',
        slug: 'iit-jee-main',
        category: 'IIT_JEE',
        description: 'Joint Entrance Examination for engineering colleges',
        syllabus: {
          subjects: ['Physics', 'Chemistry', 'Mathematics'],
          pattern: 'Computer Based Test',
          duration: '3 hours'
        },
        createdById: superAdmin.id
      }
    })
  ]);

  console.log('✅ Sample exams created');

  // Create topics
  const topics = await Promise.all([
    prisma.topic.upsert({
      where: { slug: 'indian-history' },
      update: {},
      create: {
        name: 'Indian History',
        slug: 'indian-history',
        meta: { category: 'History', difficulty: 'MEDIUM' }
      }
    }),
    prisma.topic.upsert({
      where: { slug: 'indian-polity' },
      update: {},
      create: {
        name: 'Indian Polity',
        slug: 'indian-polity',
        meta: { category: 'Polity', difficulty: 'MEDIUM' }
      }
    }),
    prisma.topic.upsert({
      where: { slug: 'physics-mechanics' },
      update: {},
      create: {
        name: 'Physics - Mechanics',
        slug: 'physics-mechanics',
        meta: { category: 'Physics', difficulty: 'HARD' }
      }
    }),
    prisma.topic.upsert({
      where: { slug: 'quantitative-aptitude' },
      update: {},
      create: {
        name: 'Quantitative Aptitude',
        slug: 'quantitative-aptitude',
        meta: { category: 'Mathematics', difficulty: 'MEDIUM' }
      }
    })
  ]);

  console.log('✅ Topics created');

  // Create exam papers for past questions
  const examPapers = await Promise.all([
    prisma.examPaper.upsert({
      where: {
        exam_year_session_unique: {
          examId: exams[0].id,
          year: 2023,
          session: 'Prelims'
        }
      },
      update: {},
      create: {
        exam: { connect: { id: exams[0].id } },
        year: 2023,
        session: 'Prelims',
        sourceUrl: 'https://example.com/upsc-2023-prelims.pdf'
      }
    }),
    prisma.examPaper.upsert({
      where: {
        exam_year_session_unique: {
          examId: exams[1].id,
          year: 2023,
          session: 'Tier-1'
        }
      },
      update: {},
      create: {
        exam: { connect: { id: exams[1].id } },
        year: 2023,
        session: 'Tier-1',
        sourceUrl: 'https://example.com/ssc-cgl-2023-tier1.pdf'
      }
    }),
    prisma.examPaper.upsert({
      where: {
        exam_year_session_unique: {
          examId: exams[2].id,
          year: 2023,
          session: 'Session-1'
        }
      },
      update: {},
      create: {
        exam: { connect: { id: exams[2].id } },
        year: 2023,
        session: 'Session-1',
        sourceUrl: 'https://example.com/jee-main-2023-session1.pdf'
      }
    })
  ]);

  console.log('✅ Exam papers created');

  // Create sample questions
  const questions = [];

  // UPSC History Question
  const upscQuestion = await prisma.question.create({
    data: {
      title: 'Mughal Empire - Akbar\'s Policies',
      body: 'Which of the following policies was NOT implemented by Akbar during his reign?',
      questionType: 'MCQ',
      difficulty: 'MEDIUM',
      marks: 2,
      examId: exams[0].id,
      examPaperId: examPapers[0].id,
      topicId: topics[0].id,
      explanation: 'Akbar was known for his policy of religious tolerance (Sulh-i-Kul), administrative reforms (Mansabdari system), and cultural synthesis. He did not implement forced conversion policies.',
      createdById: superAdmin.id,
      answerOptions: {
        create: [
          { content: 'Sulh-i-Kul (Universal Peace)', order: 0, isCorrect: false },
          { content: 'Mansabdari System', order: 1, isCorrect: false },
          { content: 'Din-i-Ilahi', order: 2, isCorrect: false },
          { content: 'Forced conversion to Islam', order: 3, isCorrect: true }
        ]
      }
    },
    include: { answerOptions: true }
  });

  // SSC Quantitative Aptitude Question
  const sscQuestion = await prisma.question.create({
    data: {
      title: 'Simple Interest Calculation',
      body: 'If the simple interest on a sum of money for 2 years at 5% per annum is Rs. 200, what is the principal amount?',
      questionType: 'MCQ',
      difficulty: 'EASY',
      marks: 1,
      examId: exams[1].id,
      topicId: topics[3].id,
      explanation: 'Simple Interest = (Principal × Rate × Time) / 100. Given SI = 200, Rate = 5%, Time = 2 years. So, 200 = (P × 5 × 2) / 100. Therefore, P = Rs. 2000.',
      createdById: superAdmin.id,
      answerOptions: {
        create: [
          { content: 'Rs. 1500', order: 0, isCorrect: false },
          { content: 'Rs. 2000', order: 1, isCorrect: true },
          { content: 'Rs. 2500', order: 2, isCorrect: false },
          { content: 'Rs. 3000', order: 3, isCorrect: false }
        ]
      }
    },
    include: { answerOptions: true }
  });

  // JEE Physics Question
  const jeeQuestion = await prisma.question.create({
    data: {
      title: 'Newton\'s Laws of Motion',
      body: 'A block of mass 5 kg is placed on a rough horizontal surface. If the coefficient of friction is 0.3 and g = 10 m/s², what is the maximum static friction force?',
      questionType: 'MCQ',
      difficulty: 'MEDIUM',
      marks: 4,
      examId: exams[2].id,
      topicId: topics[2].id,
      explanation: 'Maximum static friction = μs × N = μs × mg = 0.3 × 5 × 10 = 15 N',
      createdById: superAdmin.id,
      answerOptions: {
        create: [
          { content: '10 N', order: 0, isCorrect: false },
          { content: '15 N', order: 1, isCorrect: true },
          { content: '20 N', order: 2, isCorrect: false },
          { content: '25 N', order: 3, isCorrect: false }
        ]
      }
    },
    include: { answerOptions: true }
  });

  questions.push(upscQuestion, sscQuestion, jeeQuestion);

  console.log('✅ Sample questions created');

  // Create AI-generated questions
  const aiQuestions = await Promise.all([
    prisma.question.create({
      data: {
        title: 'Indian Constitution - Fundamental Rights',
        body: 'Which Article of the Indian Constitution deals with the Right to Equality?',
        questionType: 'MCQ',
        difficulty: 'EASY',
        marks: 2,
        examId: exams[0].id,
        topicId: topics[1].id,
        isAIgenerated: true,
        explanation: 'Article 14 of the Indian Constitution guarantees the Right to Equality before law and equal protection of laws.',
        tags: ['Constitution', 'Fundamental Rights', 'Equality'],
        createdById: superAdmin.id,
        answerOptions: {
          create: [
            { content: 'Article 12', order: 0, isCorrect: false },
            { content: 'Article 14', order: 1, isCorrect: true },
            { content: 'Article 16', order: 2, isCorrect: false },
            { content: 'Article 18', order: 3, isCorrect: false }
          ]
        }
      }
    }),
    prisma.question.create({
      data: {
        title: 'Percentage Calculation',
        body: 'If 25% of a number is 75, what is 40% of the same number?',
        questionType: 'MCQ',
        difficulty: 'EASY',
        marks: 1,
        examId: exams[1].id,
        topicId: topics[3].id,
        isAIgenerated: true,
        explanation: 'If 25% of x = 75, then x = 300. Therefore, 40% of 300 = 120.',
        tags: ['Percentage', 'Basic Mathematics'],
        createdById: superAdmin.id,
        answerOptions: {
          create: [
            { content: '100', order: 0, isCorrect: false },
            { content: '120', order: 1, isCorrect: true },
            { content: '150', order: 2, isCorrect: false },
            { content: '180', order: 3, isCorrect: false }
          ]
        }
      }
    })
  ]);

  console.log('✅ AI-generated questions created');

  // Create sample quiz
  const sampleQuiz = await prisma.quiz.create({
    data: {
      title: 'UPSC Prelims Mock Test - General Studies',
      description: 'A comprehensive mock test covering various topics of UPSC Prelims',
      examId: exams[0].id,
      durationMin: 120,
      shuffle: true,
      isPublic: true,
      isPremium: false,
      createdById: superAdmin.id,
      questions: {
        create: [
          { questionId: questions[0].id, position: 0 },
          { questionId: aiQuestions[0].id, position: 1 }
        ]
      }
    }
  });

  console.log('✅ Sample quiz created');

  // Create app settings
  await Promise.all([
    prisma.appSetting.upsert({
      where: { key: 'site_name' },
      update: {},
      create: {
        key: 'site_name',
        value: 'AceMind AI'
      }
    }),
    prisma.appSetting.upsert({
      where: { key: 'max_questions_per_quiz' },
      update: {},
      create: {
        key: 'max_questions_per_quiz',
        value: 100
      }
    }),
    prisma.appSetting.upsert({
      where: { key: 'ai_generation_enabled' },
      update: {},
      create: {
        key: 'ai_generation_enabled',
        value: true
      }
    }),
    prisma.appSetting.upsert({
      where: { key: 'default_quiz_duration' },
      update: {},
      create: {
        key: 'default_quiz_duration',
        value: 60
      }
    })
  ]);

  console.log('✅ App settings created');

  // Create sample instructor user
  const instructorPassword = await bcrypt.hash('instructor123', 12);
  const instructor = await prisma.user.create({
    data: {
      email: 'instructor@acemind.ai',
      name: 'Sample Instructor',
      passwordHash: instructorPassword,
      role: 'INSTRUCTOR',
      profile: {
        create: {
          bio: 'Experienced educator specializing in competitive exam preparation',
          languageId: languages[0].id,
          education: 'M.A. in History, B.Ed.',
          preferences: {
            theme: 'light',
            notifications: true,
            specialization: ['UPSC', 'History', 'Polity']
          }
        }
      }
    }
  });

  console.log('✅ Sample instructor created');

  // Create sample student user
  const studentPassword = await bcrypt.hash('student123', 12);
  const student = await prisma.user.create({
    data: {
      email: 'student@acemind.ai',
      name: 'Sample Student',
      passwordHash: studentPassword,
      role: 'USER',
      profile: {
        create: {
          bio: 'Aspiring civil servant preparing for UPSC',
          languageId: languages[0].id,
          city: 'New Delhi',
          state: 'Delhi',
          education: 'B.A. Political Science',
          preferences: {
            theme: 'light',
            notifications: true,
            targetExam: 'UPSC'
          }
        }
      }
    }
  });

  // Create exam profile for student
  await prisma.userExamProfile.create({
    data: {
      userId: student.id,
      examId: exams[0].id,
      targetDate: new Date('2024-06-15'),
      dailyGoalMin: 180,
      progress: {
        completedTopics: ['Indian History'],
        weakAreas: ['Geography', 'Economics'],
        strongAreas: ['Polity'],
        overallProgress: 25
      }
    }
  });

  console.log('✅ Sample student and exam profile created');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Created accounts:');
  console.log('Super Admin: admin@acemind.ai / admin123');
  console.log('Instructor: instructor@acemind.ai / instructor123');
  console.log('Student: student@acemind.ai / student123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });