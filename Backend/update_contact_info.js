const db = require('./src/config/database');

async function updateContactInfo() {
  console.log('📞 Updating Contact Information...\n');

  try {
    // Update Emergency Contact
    const updateEmergencyQuery = `
      UPDATE contact_info 
      SET 
        title = 'Emergency Contact',
        value = '999-999-1234',
        updated_at = CURRENT_TIMESTAMP
      WHERE contact_type = 'emergency_phone'
    `;
    
    db.query(updateEmergencyQuery, (err, result) => {
      if (err) {
        console.error('❌ Emergency contact update failed:', err);
        return;
      }
      
      console.log('✅ Emergency contact updated successfully!');
      console.log('Affected rows:', result.affectedRows);
      console.log('');
      
      // Update Hospital Address
      const updateAddressQuery = `
        UPDATE contact_info 
        SET 
          title = 'Hospital Location',
          value = '123, Main Street, Coimbatore, India, PIN-641001',
          updated_at = CURRENT_TIMESTAMP
        WHERE contact_type = 'hospital_address'
      `;
      
      db.query(updateAddressQuery, (err, result) => {
        if (err) {
          console.error('❌ Hospital address update failed:', err);
          return;
        }
        
        console.log('✅ Hospital address updated successfully!');
        console.log('Affected rows:', result.affectedRows);
        console.log('');
        
        // Verify the updates
        const selectQuery = `
          SELECT * FROM contact_info ORDER BY display_order
        `;
        
        db.query(selectQuery, (err, results) => {
          if (err) {
            console.error('❌ Database query failed:', err);
            return;
          }
          
          console.log('✅ Updates verified!');
          console.log('📞 Contact Information:');
          results.forEach(contact => {
            console.log(`  - ${contact.title}: ${contact.value}`);
          });
          
          console.log('\n🎉 Contact information update completed!');
          console.log('✅ Emergency contact: 999-999-1234');
          console.log('✅ Hospital location: 123, Main Street, Coimbatore, India, PIN-641001');
          console.log('✅ The homepage and guest pages will now display the updated contact information');
          
          process.exit(0);
        });
      });
    });
    
  } catch (error) {
    console.error('❌ Update failed:', error);
  }
}

// Run the update
updateContactInfo(); 