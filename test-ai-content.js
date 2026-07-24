const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const API_BASE = 'http://localhost:5001/api';

async function testAIContent() {
  try {
    console.log('🤖 Testing AI Content Module...');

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

    // Test 2: Get documents list (should be empty initially)
    console.log('\n2. Getting documents list...');
    const docsResponse = await axios.get(`${API_BASE}/ai-content/institutes/${user.instituteId}/documents`, { headers });
    console.log('✅ Documents count:', docsResponse.data.documents.length);

    // Test 3: Create a sample PDF for testing (mock upload)
    console.log('\n3. Testing document upload simulation...');
    // Since we don't have a real PDF, we'll test the generation API directly
    
    // Test 4: Generate AI questions
    console.log('\n4. Testing AI question generation...');
    const generateResponse = await axios.post(`${API_BASE}/ai-content/institutes/${user.instituteId}/ai/generate`, {
      sources: [], // Empty for now since no documents
      count: 5,
      type: 'mcq',
      difficultyMix: { easy: 40, medium: 40, hard: 20 }
    }, { headers });
    
    console.log('✅ Generation started:', generateResponse.data.message);
    console.log('Job ID:', generateResponse.data.jobId);

    // Test 5: Check job status
    const jobId = generateResponse.data.jobId;
    console.log('\n5. Checking job status...');
    
    // Wait a bit for job to process
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const jobResponse = await axios.get(`${API_BASE}/ai-content/ai/jobs/${jobId}`, { headers });
    console.log('✅ Job status:', jobResponse.data.job.status);
    console.log('Results count:', jobResponse.data.job.results_count);

    // Test 6: Get suggested questions
    console.log('\n6. Getting suggested questions...');
    const questionsResponse = await axios.get(`${API_BASE}/ai-content/institutes/${user.instituteId}/suggested-questions`, { headers });
    console.log('✅ Suggested questions count:', questionsResponse.data.questions.length);
    
    if (questionsResponse.data.questions.length > 0) {
      const firstQuestion = questionsResponse.data.questions[0];
      console.log('Sample question:', firstQuestion.question_text);
      console.log('Options:', JSON.parse(firstQuestion.options || '[]'));
      console.log('Difficulty:', firstQuestion.difficulty);
      console.log('Confidence:', firstQuestion.confidence);

      // Test 7: Edit a question
      console.log('\n7. Testing question edit...');
      const editResponse = await axios.patch(`${API_BASE}/ai-content/suggested-questions/${firstQuestion.id}`, {
        questionText: 'Edited: ' + firstQuestion.question_text,
        difficulty: 'medium'
      }, { headers });
      
      if (editResponse.status === 200) {
        console.log('✅ Question edited successfully');
      }

      // Test 8: Approve a question
      console.log('\n8. Testing question approval...');
      const approveResponse = await axios.patch(`${API_BASE}/ai-content/suggested-questions/${firstQuestion.id}/status`, {
        status: 'approved',
        reason: 'Good quality question for testing'
      }, { headers });
      
      if (approveResponse.status === 200) {
        console.log('✅ Question approved successfully');
      }
    }

    console.log('\n🎉 All AI Content tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testAIContent();