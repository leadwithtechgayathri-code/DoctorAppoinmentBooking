require('dotenv').config();
const mysql = require('mysql2');

// Use hardcoded values to ensure correct connection
const connection = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'doctor_app', // Changed from 'root' to 'doctor_app'
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'doctor_appointment'
});

connection.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    console.log('\n💡 If you get access denied error, please:');
    console.log('1. Create a MySQL user: CREATE USER "doctor_app"@"localhost" IDENTIFIED BY "";');
    console.log('2. Grant privileges: GRANT ALL PRIVILEGES ON doctor_appointment.* TO "doctor_app"@"localhost";');
    console.log('3. Flush privileges: FLUSH PRIVILEGES;');
    return;
  }
  console.log('Connected to MySQL database!');
});

module.exports = connection;
