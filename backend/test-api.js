const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';
const AUTH_TOKEN = 'fake-jwt-token'; // This will fail auth, but test if endpoints exist

async function testAPI() {
  console.log('🧪 Testing API endpoints...');
  console.log('Base URL:', API_BASE);

  // Test 1: GET /api/checkpoints (should return 401 - unauthorized)
  console.log('\n📋 Testing GET /api/checkpoints');
  try {
    const response = await axios.get(`${API_BASE}/checkpoints`);
    console.log('✅ Status:', response.status);
    console.log('📦 Data:', response.data);
  } catch (error) {
    if (error.response) {
      console.log(`⚠️ Status: ${error.response.status} (${error.response.status === 401 ? 'Expected - No Auth' : 'Unexpected'})`);
      console.log('📦 Error:', error.response.data);
    } else {
      console.log('❌ Connection error:', error.message);
    }
  }

  // Test 2: POST /api/checkpoints (should return 401 - unauthorized)  
  console.log('\n📝 Testing POST /api/checkpoints');
  try {
    const response = await axios.post(`${API_BASE}/checkpoints`, {
      name: 'Test Checkpoint',
      latitude: 14.5995,
      longitude: 120.9842,
      active: true
    });
    console.log('✅ Status:', response.status);
    console.log('📦 Data:', response.data);
  } catch (error) {
    if (error.response) {
      console.log(`⚠️ Status: ${error.response.status} (${error.response.status === 401 ? 'Expected - No Auth' : 'Unexpected'})`);
      console.log('📦 Error:', error.response.data);
    } else {
      console.log('❌ Connection error:', error.message);
    }
  }

  // Test 3: Test with Authorization header
  console.log('\n🔐 Testing with Authorization header');
  try {
    const response = await axios.get(`${API_BASE}/checkpoints`, {
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`
      }
    });
    console.log('✅ Status:', response.status);
    console.log('📦 Data:', response.data);
  } catch (error) {
    if (error.response) {
      console.log(`⚠️ Status: ${error.response.status}`);
      console.log('📦 Error:', error.response.data);
    } else {
      console.log('❌ Connection error:', error.message);
    }
  }

  console.log('\n🎉 API endpoint testing completed!');
  console.log('💡 Note: 401 errors are expected without proper authentication setup');
}

// Add axios to dependencies if not present
testAPI().catch(error => {
  console.error('❌ Test failed:', error.message);
  process.exit(1);
});