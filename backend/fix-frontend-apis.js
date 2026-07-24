const fs = require('fs');
const path = require('path');

function fixFrontendAPIs() {
  console.log('🔧 Fixing Frontend API Calls...');

  const frontendDir = path.join(__dirname, '..', 'frontend', 'src');
  
  // Common API fixes
  const fixes = [
    {
      // Fix API base URL
      search: /\/api\//g,
      replace: 'http://localhost:5001/api/',
      description: 'Fix API base URL'
    },
    {
      // Fix missing examCategoryId default
      search: /examCategoryId:\s*(\w+)/g,
      replace: 'examCategoryId: $1 || 1',
      description: 'Add default examCategoryId'
    }
  ];

  function processFile(filePath) {
    if (!fs.existsSync(filePath)) return;
    
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    fixes.forEach(fix => {
      if (fix.search.test(content)) {
        content = content.replace(fix.search, fix.replace);
        modified = true;
        console.log(`  ✅ Applied: ${fix.description} in ${path.basename(filePath)}`);
      }
    });

    if (modified) {
      fs.writeFileSync(filePath, content);
    }
  }

  // Process common frontend files
  const filesToCheck = [
    path.join(frontendDir, 'pages', 'institute', 'questions', 'generate.js'),
    path.join(frontendDir, 'components', 'questions', 'QuestionGenerator.js'),
    path.join(frontendDir, 'store', 'authStore.js'),
    path.join(frontendDir, 'utils', 'api.js')
  ];

  filesToCheck.forEach(processFile);

  // Create a simple API utility if it doesn't exist
  const apiUtilPath = path.join(frontendDir, 'utils', 'api.js');
  if (!fs.existsSync(apiUtilPath)) {
    const apiUtilContent = `
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export const api = {
  get: async (endpoint, token) => {
    const response = await fetch(\`\${API_BASE_URL}\${endpoint}\`, {
      headers: {
        'Authorization': \`Bearer \${token}\`,
        'Content-Type': 'application/json'
      }
    });
    return response.json();
  },

  post: async (endpoint, data, token) => {
    const response = await fetch(\`\${API_BASE_URL}\${endpoint}\`, {
      method: 'POST',
      headers: {
        'Authorization': \`Bearer \${token}\`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    return response.json();
  }
};

export default api;
`;
    
    // Ensure utils directory exists
    const utilsDir = path.dirname(apiUtilPath);
    if (!fs.existsSync(utilsDir)) {
      fs.mkdirSync(utilsDir, { recursive: true });
    }
    
    fs.writeFileSync(apiUtilPath, apiUtilContent);
    console.log('  ✅ Created API utility file');
  }

  console.log('✅ Frontend API fixes completed');
}

// Create a simple test endpoint for frontend
function createTestEndpoint() {
  const testEndpointPath = path.join(__dirname, 'src', 'routes', 'test.js');
  const testEndpointContent = `
const express = require('express');
const router = express.Router();

// Simple test endpoint for frontend
router.get('/ping', (req, res) => {
  res.json({ 
    message: 'API is working', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV 
  });
});

// Get exam categories for frontend
router.get('/exam-categories', (req, res) => {
  res.json({
    categories: [
      { id: 1, name: 'UPSC Civil Services', code: 'UPSC' },
      { id: 2, name: 'SSC Combined Graduate Level', code: 'SSC_CGL' },
      { id: 3, name: 'Banking Exams', code: 'BANKING' },
      { id: 4, name: 'Railway Recruitment', code: 'RAILWAY' },
      { id: 5, name: 'State PSC', code: 'STATE_PSC' }
    ]
  });
});

module.exports = router;
`;

  fs.writeFileSync(testEndpointPath, testEndpointContent);
  console.log('✅ Created test endpoint');
}

if (require.main === module) {
  fixFrontendAPIs();
  createTestEndpoint();
}

module.exports = { fixFrontendAPIs };