const axios = require('axios');

const API_BASE = 'http://localhost:5001/api';

async function testAdminAPI() {
  try {
    console.log('🔧 Testing Admin API...');

    // Test 1: Login as super admin
    console.log('\n1. Logging in as super admin...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      email: 'superadmin@test.com',
      password: 'admin123'
    });
    
    const token = loginResponse.data.token;
    const user = loginResponse.data.user;
    console.log('✅ Login successful:', user.email, 'Role:', user.role);

    const headers = { Authorization: `Bearer ${token}` };

    // Test 2: Get users list
    console.log('\n2. Getting users list...');
    const usersResponse = await axios.get(`${API_BASE}/admin/users?limit=10`, { headers });
    console.log('✅ Users fetched:', usersResponse.data.users.length);
    console.log('Sample users:', usersResponse.data.users.slice(0, 3).map(u => `${u.first_name} ${u.last_name} (${u.role})`));

    // Test 3: Get specific user details
    if (usersResponse.data.users.length > 0) {
      const testUser = usersResponse.data.users.find(u => u.role === 'student');
      if (testUser) {
        console.log('\n3. Getting user details...');
        const userResponse = await axios.get(`${API_BASE}/admin/users/${testUser.id}`, { headers });
        console.log('✅ User details:', userResponse.data.user.email, 'Test attempts:', userResponse.data.user.activity.testAttempts);
      }
    }

    // Test 4: Search users
    console.log('\n4. Searching users...');
    const searchResponse = await axios.get(`${API_BASE}/admin/users?q=test&role=student`, { headers });
    console.log('✅ Search results:', searchResponse.data.users.length, 'students found');

    // Test 5: Test impersonation (but don't actually use the token)
    const studentUser = usersResponse.data.users.find(u => u.role === 'student');
    if (studentUser) {
      console.log('\n5. Testing impersonation...');
      const impersonateResponse = await axios.post(`${API_BASE}/admin/users/${studentUser.id}/impersonate`, {
        reason: 'Testing impersonation functionality for development'
      }, { headers });
      console.log('✅ Impersonation token created for:', impersonateResponse.data.targetUser.email);
      console.log('Token expires in:', impersonateResponse.data.expiresIn, 'seconds');
    }

    console.log('\n🎉 All admin API tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testAdminAPI();