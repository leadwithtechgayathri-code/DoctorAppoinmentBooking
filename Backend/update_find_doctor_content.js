const db = require('./src/config/database');

async function updateFindDoctorContent() {
  console.log('📄 Updating Find Doctor Section Content...\n');

  try {
    const updateQuery = `
      UPDATE homepage_content 
      SET 
        title = 'Avoid Hassles & Delays',
        subtitle = 'Have StreamHawk Online Service better and quicker!',
        description = 'Don\\'t worry! Find your doctor online! Book as you wish with ease. We offer you a free channel to service, make your appointment now.',
        button_text = 'Find Doctors',
        updated_at = CURRENT_TIMESTAMP
      WHERE section_name = 'find-doctor'
    `;
    
    db.query(updateQuery, (err, result) => {
      if (err) {
        console.error('❌ Database update failed:', err);
        return;
      }
      
      console.log('✅ Find doctor content updated successfully!');
      console.log('Affected rows:', result.affectedRows);
      console.log('');
      
      // Verify the update
      const selectQuery = `
        SELECT * FROM homepage_content WHERE section_name = 'find-doctor'
      `;
      
      db.query(selectQuery, (err, results) => {
        if (err) {
          console.error('❌ Database query failed:', err);
          return;
        }
        
        if (results.length > 0) {
          console.log('✅ Update verified!');
          console.log('Title:', results[0].title);
          console.log('Subtitle:', results[0].subtitle);
          console.log('Description:', results[0].description);
          console.log('Button Text:', results[0].button_text);
          console.log('Updated at:', results[0].updated_at);
        } else {
          console.log('❌ No data found');
        }
        
        console.log('\n🎉 Find doctor content update completed!');
        console.log('✅ Database is now connected to the homepage find doctor section');
        console.log('✅ The homepage will now display dynamic find doctor content from the database');
        
        process.exit(0);
      });
    });
    
  } catch (error) {
    console.error('❌ Update failed:', error);
  }
}

// Run the update
updateFindDoctorContent(); 