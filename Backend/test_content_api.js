const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api/content';

// Test function to check all content endpoints
async function testContentAPI() {
  console.log('🧪 Testing Content Management API...\n');

  try {
    // Test homepage content
    console.log('📄 Testing homepage content endpoint...');
    const homepageResponse = await axios.get(`${BASE_URL}/homepage`);
    console.log('✅ Homepage content loaded:', homepageResponse.data.length, 'items');
    if (homepageResponse.data.length > 0) {
      console.log('Sample data:', homepageResponse.data[0]);
    }

    // Test banners
    console.log('\n📢 Testing banners endpoint...');
    const bannersResponse = await axios.get(`${BASE_URL}/banners`);
    console.log('✅ Banners loaded:', bannersResponse.data.length, 'items');
    if (bannersResponse.data.length > 0) {
      console.log('Sample banner:', bannersResponse.data[0]);
    }

    // Test legacy items
    console.log('\n🏛️ Testing legacy items endpoint...');
    const legacyResponse = await axios.get(`${BASE_URL}/legacy-items`);
    console.log('✅ Legacy items loaded:', legacyResponse.data.length, 'items');
    if (legacyResponse.data.length > 0) {
      console.log('Sample legacy item:', legacyResponse.data[0]);
    }

    // Test specialties
    console.log('\n🏥 Testing specialties endpoint...');
    const specialtiesResponse = await axios.get(`${BASE_URL}/specialties`);
    console.log('✅ Specialties loaded:', specialtiesResponse.data.length, 'items');
    if (specialtiesResponse.data.length > 0) {
      console.log('Sample specialty:', specialtiesResponse.data[0]);
    }

    // Test contact info
    console.log('\n📞 Testing contact info endpoint...');
    const contactResponse = await axios.get(`${BASE_URL}/contact-info`);
    console.log('✅ Contact info loaded:', contactResponse.data.length, 'items');
    if (contactResponse.data.length > 0) {
      console.log('Sample contact info:', contactResponse.data[0]);
    }

    console.log('\n🎉 All API endpoints are working correctly!');
    console.log('\n📊 Summary:');
    console.log(`- Homepage content: ${homepageResponse.data.length} items`);
    console.log(`- Banners: ${bannersResponse.data.length} items`);
    console.log(`- Legacy items: ${legacyResponse.data.length} items`);
    console.log(`- Specialties: ${specialtiesResponse.data.length} items`);
    console.log(`- Contact info: ${contactResponse.data.length} items`);

  } catch (error) {
    console.error('❌ Error testing API:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the backend server is running on port 3000');
      console.log('Run: cd backend && npm start');
    }
  }
}

// Run the test
testContentAPI(); 