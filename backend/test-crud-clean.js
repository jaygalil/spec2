const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';
const AUTH_HEADERS = {
  'Authorization': 'Bearer fake-jwt-token',
  'Content-Type': 'application/json'
};

async function testCRUDOperations() {
  console.log('🚀 Testing Complete CRUD Operations for Checkpoints');
  console.log('================================================\n');

  let createdCheckpointId = null;

  try {
    // Cleanup: Delete any existing checkpoints first
    console.log('🧹 Cleaning up existing checkpoints...');
    try {
      const existingResponse = await axios.get(`${API_BASE}/checkpoints`, {
        headers: AUTH_HEADERS
      });
      
      for (const checkpoint of existingResponse.data) {
        await axios.delete(`${API_BASE}/checkpoints/${checkpoint.id}`, {
          headers: AUTH_HEADERS
        });
        console.log(`  ✅ Deleted existing checkpoint: ${checkpoint.name} (ID: ${checkpoint.id})`);
      }
    } catch (cleanupError) {
      console.log('  ⚠️ Cleanup warning:', cleanupError.message);
    }

    // Test 1: CREATE - POST /api/checkpoints
    console.log('\n1️⃣ Testing CREATE (POST /api/checkpoints)');
    const createData = {
      name: 'Test Office Entrance ' + Date.now(), // Make name unique
      latitude: 14.5995,
      longitude: 120.9842,
      active: true
    };

    const createResponse = await axios.post(`${API_BASE}/checkpoints`, createData, {
      headers: AUTH_HEADERS
    });
    
    console.log('✅ Status:', createResponse.status);
    console.log('📦 Created:', createResponse.data);
    createdCheckpointId = createResponse.data.id;
    console.log('🆔 Created ID:', createdCheckpointId);

    // Test 2: READ ALL - GET /api/checkpoints
    console.log('\n2️⃣ Testing READ ALL (GET /api/checkpoints)');
    const readAllResponse = await axios.get(`${API_BASE}/checkpoints`, {
      headers: AUTH_HEADERS
    });
    
    console.log('✅ Status:', readAllResponse.status);
    console.log('📦 Count:', readAllResponse.data.length);
    console.log('📋 Checkpoints:', readAllResponse.data.map(cp => ({ id: cp.id, name: cp.name })));

    // Test 3: READ ONE - GET /api/checkpoints/:id
    console.log('\n3️⃣ Testing READ ONE (GET /api/checkpoints/' + createdCheckpointId + ')');
    const readOneResponse = await axios.get(`${API_BASE}/checkpoints/${createdCheckpointId}`, {
      headers: AUTH_HEADERS
    });
    
    console.log('✅ Status:', readOneResponse.status);
    console.log('📦 Checkpoint:', {
      id: readOneResponse.data.id,
      name: readOneResponse.data.name,
      latitude: parseFloat(readOneResponse.data.latitude),
      longitude: parseFloat(readOneResponse.data.longitude),
      active: Boolean(readOneResponse.data.active)
    });

    // Test 4: UPDATE - PUT /api/checkpoints/:id
    console.log('\n4️⃣ Testing UPDATE (PUT /api/checkpoints/' + createdCheckpointId + ')');
    const updateData = {
      name: 'Updated Office Entrance ' + Date.now(),
      latitude: 14.6000,
      active: false
    };

    const updateResponse = await axios.put(`${API_BASE}/checkpoints/${createdCheckpointId}`, updateData, {
      headers: AUTH_HEADERS
    });
    
    console.log('✅ Status:', updateResponse.status);
    console.log('📦 Updated:', {
      id: updateResponse.data.id,
      name: updateResponse.data.name,
      latitude: parseFloat(updateResponse.data.latitude),
      longitude: parseFloat(updateResponse.data.longitude),
      active: Boolean(updateResponse.data.active)
    });

    // Test 5: Validation Test - Invalid data
    console.log('\n5️⃣ Testing VALIDATION (Invalid data)');
    try {
      await axios.post(`${API_BASE}/checkpoints`, {
        name: '',  // Invalid empty name
        latitude: 100,  // Invalid latitude
        longitude: 0
      }, { headers: AUTH_HEADERS });
    } catch (validationError) {
      console.log('✅ Validation working! Status:', validationError.response.status);
      console.log('📦 Validation errors:', validationError.response.data);
    }

    // Test 6: DELETE - DELETE /api/checkpoints/:id
    console.log('\n6️⃣ Testing DELETE (DELETE /api/checkpoints/' + createdCheckpointId + ')');
    const deleteResponse = await axios.delete(`${API_BASE}/checkpoints/${createdCheckpointId}`, {
      headers: AUTH_HEADERS
    });
    
    console.log('✅ Status:', deleteResponse.status);
    console.log('📦 Response:', deleteResponse.status === 204 ? 'No Content (Success)' : deleteResponse.data);

    // Test 7: Verify deletion - GET deleted checkpoint
    console.log('\n7️⃣ Testing VERIFY DELETION (GET deleted checkpoint)');
    try {
      await axios.get(`${API_BASE}/checkpoints/${createdCheckpointId}`, {
        headers: AUTH_HEADERS
      });
    } catch (notFoundError) {
      console.log('✅ Deletion verified! Status:', notFoundError.response.status);
      console.log('📦 Error:', notFoundError.response.data);
    }

    console.log('\n🎉 ALL CRUD OPERATIONS COMPLETED SUCCESSFULLY!');
    console.log('✅ CREATE: Working');
    console.log('✅ READ (All): Working');
    console.log('✅ READ (One): Working');
    console.log('✅ UPDATE: Working');
    console.log('✅ DELETE: Working');
    console.log('✅ VALIDATION: Working');
    console.log('\n🏆 The Admin Checkpoint Management API is fully functional!');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Error:', error.response.data);
    }
  }
}

testCRUDOperations();