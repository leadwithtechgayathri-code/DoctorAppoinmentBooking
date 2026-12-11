/**
 * PostgreSQL database setup for the Doctor Appointment System.
 *
 *   node setup_database.js
 *
 * 1. Creates the database (DB_NAME, default "doctor_appointment") if missing.
 * 2. Loads database_postgres.sql (tables, triggers, default content).
 * 3. Seeds the default users from the README with bcrypt-hashed passwords:
 *      admin@example.com   / admin123   (ADMIN)
 *      doctor@example.com  / doctor123  (DOCTOR)
 *      patient@example.com / patient123 (PATIENT)
 *
 * Connection settings come from src/.env (DB_HOST, DB_PORT, DB_USER,
 * DB_PASSWORD, DB_NAME). Safe to run more than once.
 */
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, 'src', '.env') });
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const base = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || ''
};
const dbName = process.env.DB_NAME || 'doctor_appointment';

const DEFAULT_USERS = [
  { id: 'admin-001', name: 'System Administrator', email: 'admin@example.com', password: 'admin123', role: 'ADMIN', department: 'Administration' },
  { id: 'doc-001', name: 'John Doe', email: 'doctor@example.com', password: 'doctor123', role: 'DOCTOR', department: 'Cardiology' },
  { id: 'pat-001', name: 'Patient User', email: 'patient@example.com', password: 'patient123', role: 'PATIENT', department: null }
];

async function setupDatabase() {
  console.log(`🔧 Setting up PostgreSQL database "${dbName}" on ${base.host}:${base.port} as ${base.user}...`);

  // 1. Create the database if it does not exist
  const admin = new Client({ ...base, database: 'postgres' });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (exists.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
    console.log(`✅ Database "${dbName}" created`);
  } else {
    console.log(`ℹ️  Database "${dbName}" already exists`);
  }
  await admin.end();

  // 2. Load the schema
  const db = new Client({ ...base, database: dbName });
  await db.connect();
  const schema = fs.readFileSync(path.join(__dirname, 'database_postgres.sql'), 'utf8');
  await db.query(schema);
  console.log('✅ Schema and default content loaded');

  // 3. Seed default users (+ matching doctor / patient profiles)
  for (const u of DEFAULT_USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    await db.query(
      `INSERT INTO users (id, name, email, password_hash, role, status, department, createdAt)
       VALUES ($1, $2, $3, $4, $5, 'active', $6, NOW())
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, role = EXCLUDED.role`,
      [u.id, u.name, u.email, hash, u.role, u.department]
    );
  }
  await db.query(
    `INSERT INTO doctor (id, user_id, full_name, qualification, experience, department, email, status, availableSlots, created_at)
     VALUES ('doc-001', 'doc-001', 'John Doe', 'MBBS, MD', 10, 'Cardiology', 'doctor@example.com', 'active', 0, NOW())
     ON CONFLICT (id) DO NOTHING`
  );
  await db.query(
    `INSERT INTO patient (id, user_id, full_name, status, profileCompleted, profileCompletionPercentage, registrationDate, createdAt, updatedAt)
     VALUES ('pat-001', 'pat-001', 'Patient User', 'active', FALSE, 0, NOW(), NOW(), NOW())
     ON CONFLICT (id) DO NOTHING`
  );
  console.log('✅ Default users seeded: admin@example.com, doctor@example.com, patient@example.com');

  const counts = await db.query(`
    SELECT 'users' AS t, COUNT(*) FROM users UNION ALL
    SELECT 'doctor', COUNT(*) FROM doctor UNION ALL
    SELECT 'patient', COUNT(*) FROM patient UNION ALL
    SELECT 'homepage_content', COUNT(*) FROM homepage_content UNION ALL
    SELECT 'specialties', COUNT(*) FROM specialties UNION ALL
    SELECT 'homepage_banners', COUNT(*) FROM homepage_banners`);
  console.table(counts.rows);
  await db.end();
  console.log('🎉 Database setup completed successfully!');
}

setupDatabase().catch((err) => {
  console.error('❌ Database setup failed:', err.message);
  process.exit(1);
});
