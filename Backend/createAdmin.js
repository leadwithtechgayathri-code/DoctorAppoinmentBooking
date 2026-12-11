const mysql = require('mysql2');
const bcrypt = require('bcryptjs');

// Database configuration
const dbConfig = {
  host: '127.0.0.1',
  user: 'root',
  password: '0000',
  database: 'doctor_appointment'
};

// Create admin user data
const adminData = {
  id: 'admin-001',
  name: 'Admin User',
  email: 'admin@example.com',
  password: 'admin1234',
  role: 'ADMIN',
  phone: '+1234567890',
  department: 'Administration',
  status: 'active'
};

async function createAdminUser() {
  const connection = mysql.createConnection(dbConfig);
  
  try {
    await new Promise((resolve, reject) => {
      connection.connect((err) => {
        if (err) {
          console.error('❌ Database connection failed:', err);
          reject(err);
          return;
        }
        console.log('✅ Connected to database');
        resolve();
      });
    });

    // Hash password
    const hashedPassword = await bcrypt.hash(adminData.password, 10);
    
    // Check if admin already exists
    const checkQuery = 'SELECT id FROM users WHERE email = ?';
    const [existingUsers] = await new Promise((resolve, reject) => {
      connection.query(checkQuery, [adminData.email], (err, results) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(results);
      });
    });

    if (existingUsers.length > 0) {
      console.log('ℹ️ Admin user already exists');
      return;
    }

    // Insert admin user
    const insertQuery = `
      INSERT INTO users (id, name, email, password_hash, role, phone, department, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
    `;
    
    const insertValues = [
      adminData.id,
      adminData.name,
      adminData.email,
      hashedPassword,
      adminData.role,
      adminData.phone,
      adminData.department,
      adminData.status
    ];

    await new Promise((resolve, reject) => {
      connection.query(insertQuery, insertValues, (err, result) => {
        if (err) {
          console.error('❌ Error creating admin user:', err);
          reject(err);
          return;
        }
        console.log('✅ Admin user created successfully');
        console.log('📧 Email:', adminData.email);
        console.log('🔑 Password:', adminData.password);
        resolve(result);
      });
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    connection.end();
  }
}

createAdminUser();
