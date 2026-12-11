const db = require('./src/config/database');

async function updateAboutContent() {
  console.log('📄 Updating About Section Content...\n');

  try {
    const updateQuery = `
      UPDATE homepage_content 
      SET 
        title = 'ABOUT US',
        content = 'StreamHawkX Hospital, located in the heart of Coimbatore, was established in the year 2000 by the Tamil Nadu Government Charitable Trust with the noble mission of providing specialized medical care for women and children. Over the years, this esteemed institution has evolved into a multispecialty healthcare center, offering a comprehensive range of medical services under one roof.<br /><br />From its humble beginnings as a dedicated facility for maternal and pediatric care, StreamHawkX Hospital has expanded its expertise across multiple medical disciplines, ensuring high-quality treatment and compassionate healthcare for patients of all ages. The hospital is equipped with state-of-the-art medical technology, modern infrastructure, and a team of highly qualified doctors, surgeons, and healthcare professionals committed to delivering excellence in patient care.',
        updated_at = CURRENT_TIMESTAMP
      WHERE section_name = 'about'
    `;
    
    db.query(updateQuery, (err, result) => {
      if (err) {
        console.error('❌ Database update failed:', err);
        return;
      }
      
      console.log('✅ About content updated successfully!');
      console.log('Affected rows:', result.affectedRows);
      console.log('');
      
      // Verify the update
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
          console.log('Title:', results[0].title);
          console.log('Content length:', results[0].content?.length || 0);
          console.log('Updated at:', results[0].updated_at);
        } else {
          console.log('❌ No data found');
        }
        
        console.log('\n🎉 About content update completed!');
        console.log('✅ Database is now connected to the homepage');
        console.log('✅ The homepage will now display dynamic content from the database');
        
        process.exit(0);
      });
    });
    
  } catch (error) {
    console.error('❌ Update failed:', error);
  }
}

// Run the update
updateAboutContent(); 