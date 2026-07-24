const bcrypt = require('bcryptjs');

// Simple seed without Prisma client issues
async function createSuperAdmin() {
  const { PrismaClient } = require('@prisma/client');
  
  try {
    const prisma = new PrismaClient();
    
    console.log('🌱 Creating super admin...');
    
    // Create super admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    
    const superAdmin = await prisma.user.create({
      data: {
        email: 'admin@acemind.ai',
        name: 'Super Admin',
        passwordHash: adminPassword,
        role: 'SUPER_ADMIN',
        profile: {
          create: {
            bio: 'System Administrator',
            preferences: {
              theme: 'light',
              notifications: true
            }
          }
        }
      }
    });
    
    console.log('✅ Super Admin created:', superAdmin.email);
    
    await prisma.$disconnect();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createSuperAdmin();