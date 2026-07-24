const axios = require('axios');

async function debugQuestionsGenerate() {
  try {
    console.log('🔍 Debugging Questions Generate API...');

    // Login first
    const loginResponse = await axios.post('http://localhost:5001/api/auth/login', {
      email: 'admin@acemind.ai',
      password: 'admin123'
    });
    const token = loginResponse.data.token;
    console.log('✅ Login successful');

    // Test different payloads to identify the issue
    const testCases = [
      {
        name: 'Minimal payload',
        data: {
          topic: 'Math',
          difficulty: 3,
          count: 1,
          examCategoryId: 1,
          subject: 'Mathematics'
        }
      },
      {
        name: 'Frontend-like payload',
        data: {
          topic: 'Mathematics',
          difficulty: '3',
          count: '2',
          examCategoryId: '1',
          subject: 'Math'
        }
      },
      {
        name: 'Missing fields',
        data: {
          topic: 'Math',
          difficulty: 3
        }
      },
      {
        name: 'Invalid examCategoryId',
        data: {
          topic: 'Math',
          difficulty: 3,
          count: 1,
          examCategoryId: 999,
          subject: 'Math'
        }
      }
    ];

    for (const testCase of testCases) {
      try {
        console.log(`\n🧪 Testing: ${testCase.name}`);
        console.log('Payload:', JSON.stringify(testCase.data, null, 2));
        
        const response = await axios.post('http://localhost:5001/api/questions/generate', testCase.data, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log('✅ Success:', response.data.message);
        
      } catch (error) {
        console.log('❌ Failed:', error.response?.data || error.message);
        console.log('Status:', error.response?.status);
        
        if (error.response?.data) {
          console.log('Response data:', JSON.stringify(error.response.data, null, 2));
        }
      }
    }

    // Check exam categories
    console.log('\n📋 Checking exam categories...');
    const categoriesResponse = await axios.get('http://localhost:5001/api/questions', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Available questions:', categoriesResponse.data.questions.length);

  } catch (error) {
    console.error('💥 Debug failed:', error.message);
  }
}

debugQuestionsGenerate();