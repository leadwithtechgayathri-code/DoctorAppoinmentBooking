const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testContentUpdate() {
  console.log('🧪 Testing Content Update with Authentication...\n');

  try {
    // Step 1: Login as admin to get a valid token
    console.log('🔐 Step 1: Logging in as admin...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@example.com',
      password: 'admin1234'
    });

    if (!loginResponse.data.token) {
      console.log('❌ Login failed: No token received');
      return;
    }

    const token = loginResponse.data.token;
    console.log('✅ Login successful! Token received');
    console.log('User role:', loginResponse.data.user.role);
    console.log('');

    // Step 2: Test updating homepage content
    console.log('📄 Step 2: Testing homepage content update...');
    try {
      const updateResponse = await axios.put(`${BASE_URL}/content/homepage/about`, {
        title: 'Updated About Us - Test',
        content: 'This is a test update to verify the content management system is working properly.'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Homepage content update successful!');
      console.log('Response:', updateResponse.data);
    } catch (error) {
      console.log('❌ Homepage content update failed:', error.response?.data || error.message);
    }
    console.log('');

    // Step 3: Test updating a banner
    console.log('📄 Step 3: Testing banner update...');
    try {
      const bannerUpdateResponse = await axios.put(`${BASE_URL}/content/banners/banner-001`, {
        title: 'Updated Banner Title - Test',
        subtitle: 'Updated Subtitle - Test',
        description: 'This is a test update to verify banner updates work properly.'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Banner update successful!');
      console.log('Response:', bannerUpdateResponse.data);
    } catch (error) {
      console.log('❌ Banner update failed:', error.response?.data || error.message);
    }
    console.log('');

    // Step 4: Test creating a new banner
    console.log('📄 Step 4: Testing banner creation...');
    try {
      const createBannerResponse = await axios.post(`${BASE_URL}/content/banners`, {
        title: 'New Test Banner',
        subtitle: 'Test Subtitle',
        description: 'This is a test banner created to verify the system works.',
        image_url: '/assets/test-banner.jpg',
        button_text: 'Test Button',
        button_link: '#',
        display_order: 3,
        status: 'active'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Banner creation successful!');
      console.log('Response:', createBannerResponse.data);
    } catch (error) {
      console.log('❌ Banner creation failed:', error.response?.data || error.message);
    }
    console.log('');

    // Step 5: Verify the updates by fetching the data
    console.log('📄 Step 5: Verifying updates by fetching data...');
    try {
      const verifyResponse = await axios.get(`${BASE_URL}/content/homepage`);
      console.log('✅ Data fetch successful!');
      console.log('Updated content found:', verifyResponse.data.length, 'sections');
      
      const aboutSection = verifyResponse.data.find(item => item.section_name === 'about');
      if (aboutSection) {
        console.log('About section title:', aboutSection.title);
        console.log('About section content:', aboutSection.content?.substring(0, 50) + '...');
      }
    } catch (error) {
      console.log('❌ Data verification failed:', error.response?.data || error.message);
    }

    console.log('\n🎉 Content update test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testContentUpdate(); 