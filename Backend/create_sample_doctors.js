const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '0000',
  database: process.env.DB_NAME || 'doctor_appointment'
});

const sampleDoctors = [
  {
    id: 'doc-001',
    user_id: 'doc-001',
    full_name: 'Dr. John Doe',
    qualification: 'MBBS, MD - Cardiology',
    experience: 15,
    avatar: null,
    contact_number: '+1-555-0101',
    department: 'Cardiology',
    email: 'john.doe@hospital.com',
    gender: 'Male',
    joiningMonth: 3,
    joiningYear: 2010,
    languages: 'English,Spanish',
    licence_key: 'CARD001',
    schedule: 'Mon-Fri 9AM-5PM',
    availableSlots: 20,
    status: 'active',
    createdBy: 'admin-001',
    created_at: new Date()
  },
  {
    id: 'doc-002',
    user_id: 'doc-002',
    full_name: 'Dr. Sarah Johnson',
    qualification: 'MBBS, MD - Dermatology',
    experience: 12,
    avatar: null,
    contact_number: '+1-555-0102',
    department: 'Dermatology',
    email: 'sarah.johnson@hospital.com',
    gender: 'Female',
    joiningMonth: 6,
    joiningYear: 2012,
    languages: 'English,French',
    licence_key: 'DERM001',
    schedule: 'Mon-Fri 10AM-6PM',
    availableSlots: 15,
    status: 'active',
    createdBy: 'admin-001',
    created_at: new Date()
  },
  {
    id: 'doc-003',
    user_id: 'doc-003',
    full_name: 'Dr. Michael Chen',
    qualification: 'MBBS, MD - Neurology',
    experience: 18,
    avatar: null,
    contact_number: '+1-555-0103',
    department: 'Neurology',
    email: 'michael.chen@hospital.com',
    gender: 'Male',
    joiningMonth: 1,
    joiningYear: 2008,
    languages: 'English,Chinese',
    licence_key: 'NEUR001',
    schedule: 'Mon-Fri 8AM-4PM',
    availableSlots: 25,
    status: 'active',
    createdBy: 'admin-001',
    created_at: new Date()
  },
  {
    id: 'doc-004',
    user_id: 'doc-004',
    full_name: 'Dr. Emily Rodriguez',
    qualification: 'MBBS, MD - Pediatrics',
    experience: 10,
    avatar: null,
    contact_number: '+1-555-0104',
    department: 'Pediatrics',
    email: 'emily.rodriguez@hospital.com',
    gender: 'Female',
    joiningMonth: 9,
    joiningYear: 2015,
    languages: 'English,Spanish',
    licence_key: 'PED001',
    schedule: 'Mon-Fri 9AM-5PM',
    availableSlots: 18,
    status: 'active',
    createdBy: 'admin-001',
    created_at: new Date()
  },
  {
    id: 'doc-005',
    user_id: 'doc-005',
    full_name: 'Dr. David Wilson',
    qualification: 'MBBS, MD - Orthopedics',
    experience: 20,
    avatar: null,
    contact_number: '+1-555-0105',
    department: 'Orthopedics',
    email: 'david.wilson@hospital.com',
    gender: 'Male',
    joiningMonth: 4,
    joiningYear: 2005,
    languages: 'English',
    licence_key: 'ORTH001',
    schedule: 'Mon-Fri 8AM-6PM',
    availableSlots: 22,
    status: 'active',
    createdBy: 'admin-001',
    created_at: new Date()
  }
];

// First, create user records for the doctors
const createUserQueries = sampleDoctors.map(doctor => {
  return `INSERT INTO users (id, name, email, password_hash, role, status) VALUES 
    ('${doctor.user_id}', '${doctor.full_name}', '${doctor.email}', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'DOCTOR', 'active')
    ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email)`;
});

// Then, create doctor records
const createDoctorQueries = sampleDoctors.map(doctor => {
  return `INSERT INTO doctor (id, user_id, full_name, qualification, experience, avatar, contact_number, department, email, gender, joiningMonth, joiningYear, languages, licence_key, schedule, availableSlots, status, createdBy, created_at) VALUES 
    ('${doctor.id}', '${doctor.user_id}', '${doctor.full_name}', '${doctor.qualification}', ${doctor.experience}, ${doctor.avatar ? `'${doctor.avatar}'` : 'NULL'}, '${doctor.contact_number}', '${doctor.department}', '${doctor.email}', '${doctor.gender}', ${doctor.joiningMonth}, ${doctor.joiningYear}, '${doctor.languages}', '${doctor.licence_key}', '${doctor.schedule}', ${doctor.availableSlots}, '${doctor.status}', '${doctor.createdBy}', '${doctor.created_at.toISOString().slice(0, 19).replace('T', ' ')}')
    ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), department = VALUES(department), status = VALUES(status)`;
});

async function createSampleDoctors() {
  try {
    console.log('🔧 Creating sample doctors...');
    
    // Create user records first
    for (const query of createUserQueries) {
      await new Promise((resolve, reject) => {
        db.query(query, (err, result) => {
          if (err) {
            console.error('❌ Error creating user:', err);
            reject(err);
          } else {
            console.log('✅ User created/updated');
            resolve(result);
          }
        });
      });
    }
    
    // Create doctor records
    for (const query of createDoctorQueries) {
      await new Promise((resolve, reject) => {
        db.query(query, (err, result) => {
          if (err) {
            console.error('❌ Error creating doctor:', err);
            reject(err);
          } else {
            console.log('✅ Doctor created/updated');
            resolve(result);
          }
        });
      });
    }
    
    console.log('🎉 Sample doctors created successfully!');
    
    // Verify the doctors were created
    db.query('SELECT COUNT(*) as count FROM doctor WHERE status = "active"', (err, results) => {
      if (err) {
        console.error('❌ Error checking doctors:', err);
      } else {
        console.log(`📊 Total active doctors in database: ${results[0].count}`);
      }
      db.end();
    });
    
  } catch (error) {
    console.error('❌ Error creating sample doctors:', error);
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
  createSampleDoctors();
}); 