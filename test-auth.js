const axios = require('axios');

async function testAuth() {
  try {
    console.log('🔐 Testing authentication...');
    
    const loginResponse = await axios.post('http://localhost:5001/api/auth/login', {
      email: 'admin@test.com',
      password: 'admin123'
    });
    
    console.log('Login response:', loginResponse.data);
    
    const token = loginResponse.data.token;
    
    // Test /me endpoint
    const meResponse = await axios.get('http://localhost:5001/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Me response:', meResponse.data);
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testAuth();