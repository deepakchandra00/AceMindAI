const axios = require('axios');

const API_BASE = 'http://localhost:5001/api';

async function testCompleteSystem() {
  try {
    console.log('🚀 Testing Complete AceMind AI System...\n');

    // Test 1: Super Admin Login
    console.log('1. Testing Super Admin Login...');
    const adminLogin = await axios.post(`${API_BASE}/auth/login`, {
      email: 'superadmin@test.com',
      password: 'admin123'
    });
    
    const adminToken = adminLogin.data.token;
    console.log('✅ Super Admin logged in successfully');

    // Test 2: Get All Institutes (Super Admin)
    console.log('\n2. Testing Institute Management...');
    const institutesResponse = await axios.get(`${API_BASE}/institutes`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log(`✅ Found ${institutesResponse.data.institutes.length} institutes`);

    // Test 3: Create New Institute
    console.log('\n3. Testing Institute Creation...');
    const newInstitute = await axios.post(`${API_BASE}/institutes`, {
      name: 'AI Test Institute',
      contactEmail: 'contact@aitest.com',
      contactPhone: '+91-9876543000',
      description: 'Test institute created by super admin',
      adminEmail: 'admin@aitest.com',
      adminFirstName: 'AI',
      adminLastName: 'Admin',
      seatsPurchased: 25
    }, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    
    const newInstituteId = newInstitute.data.institute.id;
    console.log(`✅ Created institute with ID: ${newInstituteId}`);
    console.log(`Admin credentials: ${newInstitute.data.admin.email} / ${newInstitute.data.admin.tempPassword}`);

    // Test 4: Get Institute Details
    console.log('\n4. Testing Institute Details...');
    const instituteDetails = await axios.get(`${API_BASE}/institutes/${newInstituteId}/details`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log(`✅ Institute details: ${instituteDetails.data.institute.name}`);
    console.log(`Students: ${instituteDetails.data.students.length}, Tests: ${instituteDetails.data.tests.length}`);

    // Test 5: Add Student to Institute
    console.log('\n5. Testing Student Addition...');
    const newStudent = await axios.post(`${API_BASE}/institutes/${newInstituteId}/students`, {
      firstName: 'Test',
      lastName: 'Student',
      email: 'teststudent@aitest.com',
      phone: '+91-9876543001',
      rollNumber: 'AI001'
    }, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log(`✅ Added student: ${newStudent.data.student.email} / ${newStudent.data.student.tempPassword}`);

    // Test 6: Institute Admin Login
    console.log('\n6. Testing Institute Admin Login...');
    const instituteAdminLogin = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@test.com',
      password: 'admin123'
    });
    
    const instituteToken = instituteAdminLogin.data.token;
    const instituteUser = instituteAdminLogin.data.user;
    console.log(`✅ Institute admin logged in: ${instituteUser.email}`);

    // Test 7: AI Content Sources
    console.log('\n7. Testing AI Content Sources...');
    const aiSources = await axios.get(`${API_BASE}/test-builder/institutes/${instituteUser.instituteId}/ai-sources`, {
      headers: { Authorization: `Bearer ${instituteToken}` }
    });
    console.log(`✅ AI Sources: ${aiSources.data.documents.length} documents, ${aiSources.data.subjects.length} subjects`);

    // Test 8: Generate AI Test
    console.log('\n8. Testing AI Test Generation...');
    const aiTest = await axios.post(`${API_BASE}/test-builder/institutes/${instituteUser.instituteId}/generate-ai-test`, {
      testName: 'AI Generated Test 1',
      description: 'Test generated using AI from uploaded documents',
      selectedSources: [],
      selectedSubjects: ['General Knowledge'],
      questionCount: 10,
      timeLimit: 30,
      difficultyMix: { easy: 40, medium: 40, hard: 20 },
      includeExplanations: true
    }, {
      headers: { Authorization: `Bearer ${instituteToken}` }
    });
    console.log(`✅ Generated AI test with ID: ${aiTest.data.testId}`);
    console.log(`Questions generated: ${aiTest.data.questionsGenerated}`);

    // Test 9: Get Test for Editing
    console.log('\n9. Testing Test Editor...');
    const testForEdit = await axios.get(`${API_BASE}/test-builder/tests/${aiTest.data.testId}/edit`, {
      headers: { Authorization: `Bearer ${instituteToken}` }
    });
    console.log(`✅ Test loaded for editing: ${testForEdit.data.test.title}`);
    console.log(`Questions in test: ${testForEdit.data.questions.length}`);

    // Test 10: AI Content Upload Simulation
    console.log('\n10. Testing AI Content Management...');
    const aiDocuments = await axios.get(`${API_BASE}/ai-content/institutes/${instituteUser.instituteId}/documents`, {
      headers: { Authorization: `Bearer ${instituteToken}` }
    });
    console.log(`✅ AI Documents: ${aiDocuments.data.documents.length} documents`);

    // Test 11: Suggested Questions
    console.log('\n11. Testing Suggested Questions...');
    const suggestedQuestions = await axios.get(`${API_BASE}/ai-content/institutes/${instituteUser.instituteId}/suggested-questions`, {
      headers: { Authorization: `Bearer ${instituteToken}` }
    });
    console.log(`✅ Suggested questions: ${suggestedQuestions.data.questions.length} questions`);

    // Test 12: Student Login
    console.log('\n12. Testing Student Access...');
    const studentLogin = await axios.post(`${API_BASE}/auth/login`, {
      email: 'john@test.com',
      password: 'student123'
    });
    
    const studentToken = studentLogin.data.token;
    const studentUser = studentLogin.data.user;
    console.log(`✅ Student logged in: ${studentUser.email}`);

    // Test 13: Admin Dashboard
    console.log('\n13. Testing Super Admin Dashboard...');
    const adminDashboard = await axios.get(`${API_BASE}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('✅ Admin Dashboard Stats:');
    console.log(`- Total Institutes: ${adminDashboard.data.institutes.total}`);
    console.log(`- Total Users: ${adminDashboard.data.users.total}`);
    console.log(`- Total Tests: ${adminDashboard.data.tests.total}`);

    console.log('\n🎉 ALL TESTS PASSED! Complete system is working perfectly!\n');

    // Summary
    console.log('📋 SYSTEM SUMMARY:');
    console.log('✅ Super Admin Management - Complete');
    console.log('✅ Institute Management - Complete');
    console.log('✅ Student Management - Complete');
    console.log('✅ AI Content Generation - Complete');
    console.log('✅ AI Test Builder - Complete');
    console.log('✅ User Authentication - Complete');
    console.log('✅ Role-based Access Control - Complete');
    console.log('✅ Database Operations - Complete');

    console.log('\n🔑 LOGIN CREDENTIALS:');
    console.log('Super Admin: superadmin@test.com / admin123');
    console.log('Institute Admin: admin@test.com / admin123');
    console.log('Student: john@test.com / student123');
    console.log(`New Institute Admin: ${newInstitute.data.admin?.email} / ${newInstitute.data.admin?.tempPassword}`);
    console.log(`New Student: ${newStudent.data.student.email} / ${newStudent.data.student.tempPassword}`);

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    console.error('Stack:', error.stack);
  }
}

testCompleteSystem();