const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testAuthDebug() {
  console.log('🧪 Testing Authentication Debug...\n');

  try {
    // Step 1: Test login
    console.log('🔐 Step 1: Testing login...');
    const loginResponse = await axios.post(`${BASE_URL}/login`, {
      email: 'admin@example.com',
      password: 'admin1234'
    });

    console.log('✅ Login response:', loginResponse.data);
    const token = loginResponse.data.token;
    console.log('');

    // Step 2: Test a simple GET request (should work)
    console.log('🔐 Step 2: Testing GET request...');
    try {
      const getResponse = await axios.get(`${BASE_URL}/content/homepage`);
      console.log('✅ GET request successful');
    } catch (error) {
      console.log('❌ GET request failed:', error.response?.data || error.message);
    }
    console.log('');

    // Step 3: Test PUT request with token
    console.log('🔐 Step 3: Testing PUT request with token...');
    try {
      const putResponse = await axios.put(`${BASE_URL}/content/homepage/about`, {
        title: 'Test Update',
        content: 'Test content'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ PUT request successful:', putResponse.data);
    } catch (error) {
      console.log('❌ PUT request failed:', error.response?.data || error.message);
      console.log('Status:', error.response?.status);
      console.log('Headers:', error.response?.headers);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testAuthDebug(); 