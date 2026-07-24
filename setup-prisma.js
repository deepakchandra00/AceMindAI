#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up AceMind AI with Prisma...\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('❌ .env file not found. Please create one with DATABASE_URL');
  process.exit(1);
}

try {
  // Install Prisma dependencies
  console.log('📦 Installing Prisma dependencies...');
  execSync('cd backend && npm install @prisma/client prisma', { stdio: 'inherit' });

  // Generate Prisma client
  console.log('🔧 Generating Prisma client...');
  execSync('cd backend && npx prisma generate', { stdio: 'inherit' });

  // Run migrations
  console.log('🗄️  Running database migrations...');
  execSync('cd backend && npx prisma db push', { stdio: 'inherit' });

  // Seed database
  console.log('🌱 Seeding database...');
  execSync('cd backend && node ../prisma/seed.js', { stdio: 'inherit' });

  console.log('\n✅ Setup completed successfully!');
  console.log('\n📋 What was created:');
  console.log('• Prisma schema with comprehensive models');
  console.log('• Database tables and relationships');
  console.log('• Sample data including users, exams, and questions');
  console.log('• Admin dashboard and user management');
  console.log('• AI-powered quiz generation');
  console.log('• Question bank with past papers');
  console.log('\n🔑 Login credentials:');
  console.log('Super Admin: admin@acemind.ai / admin123');
  console.log('Instructor: instructor@acemind.ai / instructor123');
  console.log('Student: student@acemind.ai / student123');
  console.log('\n🌐 API Endpoints:');
  console.log('• Auth: /api/v2/auth/*');
  console.log('• Questions: /api/v2/questions/*');
  console.log('• Exams: /api/v2/exams/*');
  console.log('• Quizzes: /api/v2/quizzes/*');
  console.log('• Admin: /api/v2/admin/*');
  console.log('\n🎯 Key Features Implemented:');
  console.log('• 10+ years past question bank');
  console.log('• AI question generation');
  console.log('• Smart quiz builder with weak area targeting');
  console.log('• Role-based access control');
  console.log('• Comprehensive admin dashboard');
  console.log('• User progress tracking');
  console.log('• Multi-exam support (UPSC, SSC, JEE, NEET, etc.)');

} catch (error) {
  console.error('❌ Setup failed:', error.message);
  process.exit(1);
}