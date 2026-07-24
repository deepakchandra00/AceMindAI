const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5001/api';
let token = '';
let testResults = [];

// Test result logger
function logTest(endpoint, method, status, message, error = null) {
  const result = {
    endpoint,
    method,
    status: status ? '✅ PASS' : '❌ FAIL',
    message,
    error: error?.message || null,
    timestamp: new Date().toISOString()
  };
  testResults.push(result);
  console.log(`${result.status} ${method} ${endpoint}: ${message}`);
  if (error) console.log(`   Error: ${error.message}`);
}

// Authentication
async function testAuth() {
  console.log('\n🔐 Testing Authentication...');
  
  try {
    // Login
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@acemind.ai',
      password: 'admin123'
    });
    token = loginResponse.data.token;
    logTest('/auth/login', 'POST', true, 'Login successful');

    // Get current user
    const meResponse = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('/auth/me', 'GET', true, `User: ${meResponse.data.user.email}`);

  } catch (error) {
    logTest('/auth/login', 'POST', false, 'Authentication failed', error);
    throw error;
  }
}

// Questions API
async function testQuestions() {
  console.log('\n📝 Testing Questions API...');
  
  try {
    // List questions
    const listResponse = await axios.get(`${BASE_URL}/questions`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('/questions', 'GET', true, `Found ${listResponse.data.questions.length} questions`);

    // Generate questions - test with minimal payload
    try {
      const generateResponse = await axios.post(`${BASE_URL}/questions/generate`, {
        topic: 'Math',
        difficulty: 3,
        count: 1,
        examCategoryId: 1,
        subject: 'Mathematics'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      logTest('/questions/generate', 'POST', true, `Generated ${generateResponse.data.questions.length} questions`);
    } catch (genError) {
      logTest('/questions/generate', 'POST', false, 'Question generation failed', genError);
    }

    // Create question
    const createResponse = await axios.post(`${BASE_URL}/questions`, {
      questionText: 'Test question: What is 1+1?',
      questionType: 'mcq',
      options: ['1', '2', '3', '4'],
      correctAnswer: '2',
      explanation: 'Basic addition',
      difficultyLevel: 1,
      examCategoryId: 1,
      subject: 'Mathematics'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('/questions', 'POST', true, `Created question ID: ${createResponse.data.question.id}`);

    return createResponse.data.question.id;

  } catch (error) {
    logTest('/questions', 'GET', false, 'Questions API failed', error);
    return null;
  }
}

// Tests API
async function testTests(questionId) {
  console.log('\n🧪 Testing Tests API...');
  
  try {
    // List tests
    const listResponse = await axios.get(`${BASE_URL}/tests`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('/tests', 'GET', true, `Found ${listResponse.data.tests.length} tests`);

    if (questionId) {
      // Create test
      const createResponse = await axios.post(`${BASE_URL}/tests`, {
        title: `Test ${Date.now()}`,
        description: 'Automated test',
        testType: 'practice',
        examCategoryId: 1,
        durationMinutes: 30,
        totalMarks: 10,
        passingMarks: 5,
        isScheduled: false,
        questionIds: [{ id: questionId, marks: 10 }]
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      logTest('/tests', 'POST', true, `Created test ID: ${createResponse.data.testId}`);
      return createResponse.data.testId;
    }

  } catch (error) {
    logTest('/tests', 'POST', false, 'Tests API failed', error);
  }
  return null;
}

// Institutes API
async function testInstitutes() {
  console.log('\n🏢 Testing Institutes API...');
  
  try {
    // List institutes
    const listResponse = await axios.get(`${BASE_URL}/institutes`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('/institutes', 'GET', true, `Found ${listResponse.data.institutes.length} institutes`);

    // Create institute
    const createResponse = await axios.post(`${BASE_URL}/institutes`, {
      name: `Test Institute ${Date.now()}`,
      contactEmail: `test${Date.now()}@example.com`,
      contactPhone: '1234567890',
      description: 'Test institute'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('/institutes', 'POST', true, `Created institute ID: ${createResponse.data.institute.id}`);

  } catch (error) {
    logTest('/institutes', 'POST', false, 'Institutes API failed', error);
  }
}

// Additional API endpoints
async function testOtherEndpoints() {
  console.log('\n🔧 Testing Other Endpoints...');
  
  const endpoints = [
    { path: '/analytics', method: 'GET' },
    { path: '/crawling/status', method: 'GET' },
    { path: '/users', method: 'GET' }
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await axios({
        method: endpoint.method,
        url: `${BASE_URL}${endpoint.path}`,
        headers: { Authorization: `Bearer ${token}` }
      });
      logTest(endpoint.path, endpoint.method, true, 'Endpoint accessible');
    } catch (error) {
      logTest(endpoint.path, endpoint.method, false, 'Endpoint failed', error);
    }
  }
}

// Check server routes
async function checkServerRoutes() {
  console.log('\n🗂️ Checking Server Routes...');
  
  const routesDir = path.join(__dirname, 'src', 'routes');
  try {
    const files = fs.readdirSync(routesDir);
    console.log(`Found ${files.length} route files:`);
    files.forEach(file => console.log(`  - ${file}`));
  } catch (error) {
    console.log('Could not read routes directory');
  }
}

// Generate report
function generateReport() {
  console.log('\n📊 TEST REPORT');
  console.log('='.repeat(50));
  
  const passed = testResults.filter(r => r.status === '✅ PASS').length;
  const failed = testResults.filter(r => r.status === '❌ FAIL').length;
  
  console.log(`Total Tests: ${testResults.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Success Rate: ${((passed / testResults.length) * 100).toFixed(1)}%`);
  
  if (failed > 0) {
    console.log('\n❌ FAILED TESTS:');
    testResults
      .filter(r => r.status === '❌ FAIL')
      .forEach(r => {
        console.log(`  ${r.method} ${r.endpoint}: ${r.message}`);
        if (r.error) console.log(`    Error: ${r.error}`);
      });
  }

  // Save detailed report
  const reportPath = path.join(__dirname, 'api-test-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(testResults, null, 2));
  console.log(`\n📄 Detailed report saved to: ${reportPath}`);
}

// Main test runner
async function runComprehensiveTests() {
  console.log('🚀 Starting Comprehensive API Testing...');
  console.log('Time:', new Date().toISOString());
  
  try {
    await testAuth();
    
    const questionId = await testQuestions();
    const testId = await testTests(questionId);
    
    await testInstitutes();
    await testOtherEndpoints();
    await checkServerRoutes();
    
    generateReport();
    
    console.log('\n🎉 Comprehensive testing completed!');
    
  } catch (error) {
    console.error('\n💥 Critical error during testing:', error.message);
    generateReport();
  }
}

// Run if called directly
if (require.main === module) {
  runComprehensiveTests();
}

module.exports = { runComprehensiveTests };