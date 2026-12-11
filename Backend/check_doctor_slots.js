// Check all data in doctor_slot table
const mysql = require('mysql2');

// Database connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '0000',
  database: 'doctor_appointment'
});

console.log('🔍 Checking all data in doctor_slot table...\n');

// Query to get all slots with doctor information
const query = `
  SELECT 
    ds.id,
    ds.doctor_id,
    ds.date,
    ds.startTime,
    ds.endTime,
    ds.maxPatients,
    ds.maxCapacity,
    ds.bookedCount,
    ds.isAvailable,
    ds.createdAt,
    ds.updatedAt,
    d.full_name as doctor_name,
    u.email as doctor_email
  FROM doctor_slot ds
  LEFT JOIN doctor d ON ds.doctor_id = d.id
  LEFT JOIN users u ON d.user_id = u.id
  ORDER BY ds.date ASC, ds.startTime ASC
`;

db.query(query, (err, results) => {
  if (err) {
    console.error('❌ Error querying doctor_slot table:', err);
    db.end();
    return;
  }

  console.log(`✅ Found ${results.length} slots in doctor_slot table:\n`);

  if (results.length === 0) {
    console.log('❌ No slots found in doctor_slot table');
    console.log('💡 You may need to create some slots first');
  } else {
    // Group by doctor for better readability
    const slotsByDoctor = {};
    results.forEach(slot => {
      const doctorKey = `${slot.doctor_id} (${slot.doctor_name || 'Unknown'})`;
      if (!slotsByDoctor[doctorKey]) {
        slotsByDoctor[doctorKey] = [];
      }
      slotsByDoctor[doctorKey].push(slot);
    });

    Object.keys(slotsByDoctor).forEach(doctorKey => {
      const slots = slotsByDoctor[doctorKey];
      console.log(`👨‍⚕️ Doctor: ${doctorKey}`);
      console.log(`📧 Email: ${slots[0].doctor_email || 'N/A'}`);
      console.log(`📊 Total slots: ${slots.length}\n`);
      
      slots.forEach(slot => {
        const status = slot.isAvailable ? '✅ Available' : '❌ Unavailable';
        const bookingStatus = slot.bookedCount >= slot.maxPatients ? 'FULL' : `${slot.bookedCount}/${slot.maxPatients} booked`;
        console.log(`  📅 ${slot.date} ${slot.startTime}-${slot.endTime} (${bookingStatus}) - ${status}`);
      });
      console.log('');
    });

    // Summary statistics
    console.log('📈 Summary Statistics:');
    console.log(`  Total slots: ${results.length}`);
    console.log(`  Available slots: ${results.filter(s => s.isAvailable).length}`);
    console.log(`  Unavailable slots: ${results.filter(s => !s.isAvailable).length}`);
    console.log(`  Total booked: ${results.reduce((sum, s) => sum + s.bookedCount, 0)}`);
    console.log(`  Total capacity: ${results.reduce((sum, s) => sum + s.maxPatients, 0)}`);
    
    // Date range
    const dates = results.map(s => s.date).sort();
    if (dates.length > 0) {
      console.log(`  Date range: ${dates[0]} to ${dates[dates.length - 1]}`);
    }
  }

  db.end();
}); 