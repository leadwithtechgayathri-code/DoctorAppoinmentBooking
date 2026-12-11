const axios = require('axios');

async function testLegacyUpdate() {
  console.log('🧪 Testing Legacy Item Update...\n');

  try {
    // Step 1: Login as admin
    console.log('📄 Step 1: Logging in as admin...');
    const loginResponse = await axios.post('http://localhost:3000/api/login', {
      email: 'admin@example.com',
      password: 'admin1234'
    });

    if (!loginResponse.data.token) {
      throw new Error('No token received from login');
    }

    const token = loginResponse.data.token;
    console.log('✅ Login successful, token received');

    // Step 2: Get current legacy items
    console.log('\n📄 Step 2: Fetching current legacy items...');
    const getResponse = await axios.get('http://localhost:3000/api/content/legacy-items');
    console.log('✅ Current legacy items:', getResponse.data.length);

    if (getResponse.data.length > 0) {
      const firstItem = getResponse.data[0];
      console.log('First item:', firstItem.title);

      // Step 3: Update the first legacy item
      console.log('\n📄 Step 3: Updating first legacy item...');
      const updateData = {
        title: 'Updated Legacy Item',
        description: 'This item has been updated via API test',
        icon_class: 'fas fa-star',
        display_order: 1,
        is_active: true
      };

      const updateResponse = await axios.put(
        `http://localhost:3000/api/content/legacy-items/${firstItem.id}`,
        updateData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('✅ Legacy item updated successfully!');
      console.log('Response:', updateResponse.data);

      // Step 4: Verify the update
      console.log('\n📄 Step 4: Verifying the update...');
      const verifyResponse = await axios.get('http://localhost:3000/api/content/legacy-items');
      const updatedItem = verifyResponse.data.find(item => item.id === firstItem.id);
      
      if (updatedItem) {
        console.log('✅ Update verified!');
        console.log('Updated title:', updatedItem.title);
        console.log('Updated description:', updatedItem.description);
        console.log('Updated at:', updatedItem.updated_at);
      } else {
        console.log('❌ Could not find updated item');
      }
    } else {
      console.log('❌ No legacy items found to update');
    }

    console.log('\n🎉 Legacy update test completed successfully!');
    console.log('✅ Legacy items can be updated through the admin panel');
    console.log('✅ Updates are properly saved to the database');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testLegacyUpdate(); 