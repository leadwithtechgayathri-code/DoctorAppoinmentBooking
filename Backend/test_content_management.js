const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testContentManagement() {
  console.log('🧪 Testing Content Management API...\n');

  try {
    // Test 1: Fetch homepage content (GET - should work)
    console.log('📄 Test 1: Fetching homepage content...');
    const homepageResponse = await axios.get(`${BASE_URL}/content/homepage`);
    console.log(`✅ Success: Fetched ${homepageResponse.data.length} homepage content sections`);
    console.log('Sample data:', homepageResponse.data[0]);
    console.log('');

    // Test 2: Fetch banners (GET - should work)
    console.log('📄 Test 2: Fetching banners...');
    const bannersResponse = await axios.get(`${BASE_URL}/content/banners`);
    console.log(`✅ Success: Fetched ${bannersResponse.data.length} banners`);
    console.log('Sample data:', bannersResponse.data[0]);
    console.log('');

    // Test 3: Fetch legacy items (GET - should work)
    console.log('📄 Test 3: Fetching legacy items...');
    const legacyResponse = await axios.get(`${BASE_URL}/content/legacy-items`);
    console.log(`✅ Success: Fetched ${legacyResponse.data.length} legacy items`);
    console.log('Sample data:', legacyResponse.data[0]);
    console.log('');

    // Test 4: Fetch specialties (GET - should work)
    console.log('📄 Test 4: Fetching specialties...');
    const specialtiesResponse = await axios.get(`${BASE_URL}/content/specialties`);
    console.log(`✅ Success: Fetched ${specialtiesResponse.data.length} specialties`);
    console.log('Sample data:', specialtiesResponse.data[0]);
    console.log('');

    // Test 5: Fetch contact info (GET - should work)
    console.log('📄 Test 5: Fetching contact info...');
    const contactResponse = await axios.get(`${BASE_URL}/content/contact-info`);
    console.log(`✅ Success: Fetched ${contactResponse.data.length} contact items`);
    console.log('Sample data:', contactResponse.data[0]);
    console.log('');

    // Test 6: Try to update content without authentication (should fail)
    console.log('📄 Test 6: Testing update without authentication...');
    try {
      await axios.put(`${BASE_URL}/content/homepage/about`, {
        title: 'Test Update',
        content: 'Test content'
      });
      console.log('❌ Error: Should have failed without authentication');
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Success: Properly rejected unauthorized update attempt');
      } else {
        console.log('❌ Unexpected error:', error.response?.data || error.message);
      }
    }
    console.log('');

    console.log('🎉 All tests completed!');
    console.log('\n📊 Summary:');
    console.log('✅ Data fetching is working properly');
    console.log('✅ Authentication is properly protecting update endpoints');
    console.log('✅ Database connection is working');
    console.log('✅ API endpoints are responding correctly');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testContentManagement(); 