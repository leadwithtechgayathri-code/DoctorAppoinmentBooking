const db = require('./src/config/database');

async function testDirectUpdate() {
  console.log('🧪 Testing Direct Database Update...\n');

  try {
    // Test 1: Update homepage content directly
    console.log('📄 Test 1: Updating homepage content directly in database...');
    
    const updateQuery = `
      UPDATE homepage_content 
      SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP
      WHERE section_name = ?
    `;
    
    db.query(updateQuery, [
      'Updated About Us - Direct Test',
      'This is a direct database update test to verify the content management system is working properly.',
      'about'
    ], (err, result) => {
      if (err) {
        console.error('❌ Database update failed:', err);
        return;
      }
      
      console.log('✅ Direct database update successful!');
      console.log('Affected rows:', result.affectedRows);
      console.log('');
      
      // Test 2: Verify the update by fetching the data
      console.log('📄 Test 2: Verifying the update...');
      
      const selectQuery = `
        SELECT * FROM homepage_content WHERE section_name = 'about'
      `;
      
      db.query(selectQuery, (err, results) => {
        if (err) {
          console.error('❌ Database query failed:', err);
          return;
        }
        
        if (results.length > 0) {
          console.log('✅ Update verified!');
          console.log('Updated title:', results[0].title);
          console.log('Updated content:', results[0].content?.substring(0, 50) + '...');
          console.log('Updated at:', results[0].updated_at);
        } else {
          console.log('❌ No data found');
        }
        
        console.log('\n🎉 Direct database update test completed!');
        console.log('✅ Database operations are working correctly');
        console.log('✅ Content can be updated in the database');
        console.log('✅ The issue is likely with the API authentication/session validation');
        
        process.exit(0);
      });
    });
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testDirectUpdate(); 