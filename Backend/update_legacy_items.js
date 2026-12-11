const db = require('./src/config/database');

async function updateLegacyItems() {
  console.log('📄 Updating Legacy Items Content...\n');

  try {
    // Update legacy items with better content
    const updates = [
      {
        id: 'legacy-item-001',
        title: '24+ Years of Service',
        description: 'Comprehensive healthcare and medical services provided to the Coimbatore community for over two decades',
        icon_class: 'fas fa-history'
      },
      {
        id: 'legacy-item-002',
        title: '1+ Visionary',
        description: 'Focused on a mission to make healthcare accessible, affordable, and reliable to everyone',
        icon_class: 'fas fa-eye'
      },
      {
        id: 'legacy-item-003',
        title: '32+ Departments',
        description: 'Comprehensive multidisciplinary healthcare with specialists across all major medical fields',
        icon_class: 'fas fa-building'
      }
    ];

    let updatedCount = 0;

    for (const item of updates) {
      const updateQuery = `
        UPDATE legacy_items 
        SET 
          title = ?,
          description = ?,
          icon_class = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      db.query(updateQuery, [item.title, item.description, item.icon_class, item.id], (err, result) => {
        if (err) {
          console.error(`❌ Database update failed for ${item.id}:`, err);
          return;
        }
        
        updatedCount++;
        console.log(`✅ Updated legacy item: ${item.title}`);
        
        if (updatedCount === updates.length) {
          console.log(`\n✅ Successfully updated ${updatedCount} legacy items!`);
          
          // Verify the updates
          const selectQuery = `
            SELECT * FROM legacy_items ORDER BY display_order ASC
          `;
          
          db.query(selectQuery, (err, results) => {
            if (err) {
              console.error('❌ Database query failed:', err);
              return;
            }
            
            console.log('\n✅ Legacy items verification:');
            results.forEach((item, index) => {
              console.log(`${index + 1}. ${item.title} - ${item.description}`);
            });
            
            console.log('\n🎉 Legacy items update completed!');
            console.log('✅ Database is now connected to the homepage legacy section');
            console.log('✅ The homepage will now display dynamic legacy items from the database');
            
            process.exit(0);
          });
        }
      });
    }
    
  } catch (error) {
    console.error('❌ Update failed:', error);
  }
}

// Run the update
updateLegacyItems(); 