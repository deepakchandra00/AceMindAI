const axios = require('axios');

const API_BASE = 'http://localhost:5001/api';

async function testInstituteAPI() {
  try {
    console.log('🧪 Testing Institute API...');

    // Test 1: Login as institute admin
    console.log('\n1. Logging in as institute admin...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'admin@test.com',
      password: 'admin123'
    });
    
    const token = loginResponse.data.token;
    const user = loginResponse.data.user;
    console.log('✅ Login successful:', user.email, 'Institute ID:', user.instituteId);

    const headers = { Authorization: `Bearer ${token}` };

    // Test 2: Get dashboard
    console.log('\n2. Getting institute dashboard...');
    const dashboardResponse = await axios.get(`${API_BASE}/institutes/${user.instituteId}/dashboard`, { headers });
    console.log('✅ Dashboard data:', dashboardResponse.data.dashboard);

    // Test 3: Get students
    console.log('\n3. Getting institute students...');
    const studentsResponse = await axios.get(`${API_BASE}/institutes/${user.instituteId}/students`, { headers });
    console.log('✅ Students count:', studentsResponse.data.students.length);
    console.log('Students:', studentsResponse.data.students.map(s => `${s.first_name} ${s.last_name} (${s.email})`));

    // Test 4: Add a new student
    console.log('\n4. Adding new student...');
    const newStudentResponse = await axios.post(`${API_BASE}/institutes/${user.instituteId}/students`, {
      firstName: 'Test',
      lastName: 'Student',
      email: 'newstudent@test.com',
      phone: '+91-9876543299',
      rollNumber: 'TEST001'
    }, { headers });
    console.log('✅ Student added:', newStudentResponse.data.message);

    // Test 5: Get updated students list
    console.log('\n5. Getting updated students list...');
    const updatedStudentsResponse = await axios.get(`${API_BASE}/institutes/${user.instituteId}/students`, { headers });
    console.log('✅ Updated students count:', updatedStudentsResponse.data.students.length);

    // Test 6: Get updated dashboard
    console.log('\n6. Getting updated dashboard...');
    const updatedDashboardResponse = await axios.get(`${API_BASE}/institutes/${user.instituteId}/dashboard`, { headers });
    console.log('✅ Updated dashboard:', updatedDashboardResponse.data.dashboard);

    console.log('\n🎉 All tests passed! Institute API is working correctly.');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testInstituteAPI();