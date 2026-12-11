const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '0000',
  database: process.env.DB_NAME || 'doctor_appointment'
});

// Sample slots for the next 7 days
const createSampleSlots = () => {
  const slots = [];
  const doctorIds = ['doc-001', 'doc-002', 'doc-003', 'doc-004', 'doc-005'];
  const timeSlots = [
    { start: '09:00:00', end: '10:00:00' },
    { start: '10:00:00', end: '11:00:00' },
    { start: '11:00:00', end: '12:00:00' },
    { start: '14:00:00', end: '15:00:00' },
    { start: '15:00:00', end: '16:00:00' },
    { start: '16:00:00', end: '17:00:00' }
  ];

  // Create slots for the next 7 days
  for (let day = 0; day < 7; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    const dateStr = date.toISOString().split('T')[0];

    doctorIds.forEach(doctorId => {
      timeSlots.forEach((timeSlot, index) => {
        slots.push({
          id: `slot-${doctorId}-${dateStr}-${index}`,
          doctor_id: doctorId,
          date: dateStr,
          startTime: timeSlot.start,
          endTime: timeSlot.end,
          maxPatients: 3,
          maxCapacity: 3,
          bookedCount: Math.floor(Math.random() * 2), // Random booking count
          isAvailable: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      });
    });
  }

  return slots;
};

const sampleSlots = createSampleSlots();

const createSlotQueries = sampleSlots.map(slot => {
  return `INSERT INTO doctor_slot (id, doctor_id, date, startTime, endTime, maxPatients, maxCapacity, bookedCount, isAvailable, createdAt, updatedAt) VALUES 
    ('${slot.id}', '${slot.doctor_id}', '${slot.date}', '${slot.startTime}', '${slot.endTime}', ${slot.maxPatients}, ${slot.maxCapacity}, ${slot.bookedCount}, ${slot.isAvailable}, '${slot.createdAt.toISOString().slice(0, 19).replace('T', ' ')}', '${slot.updatedAt.toISOString().slice(0, 19).replace('T', ' ')}')
    ON DUPLICATE KEY UPDATE startTime = VALUES(startTime), endTime = VALUES(endTime), isAvailable = VALUES(isAvailable)`;
});

async function createSampleSlotsData() {
  try {
    console.log('🔧 Creating sample doctor slots...');
    
    for (const query of createSlotQueries) {
      await new Promise((resolve, reject) => {
        db.query(query, (err, result) => {
          if (err) {
            console.error('❌ Error creating slot:', err);
            reject(err);
          } else {
            console.log('✅ Slot created/updated');
            resolve(result);
          }
        });
      });
    }
    
    console.log('🎉 Sample slots created successfully!');
    
    // Verify the slots were created
    db.query('SELECT COUNT(*) as count FROM doctor_slot WHERE isAvailable = 1', (err, results) => {
      if (err) {
        console.error('❌ Error checking slots:', err);
      } else {
        console.log(`📊 Total available slots in database: ${results[0].count}`);
      }
      db.end();
    });
    
  } catch (error) {
    console.error('❌ Error creating sample slots:', error);
    db.end();
  }
}

// Connect to database and run the script
db.connect((err) => {
  if (err) {
    console.error('❌ Error connecting to database:', err);
    return;
  }
  console.log('✅ Connected to database');
  createSampleSlotsData();
}); 