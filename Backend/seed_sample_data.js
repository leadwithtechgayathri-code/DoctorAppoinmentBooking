/**
 * Sample data for the Doctor Appointment System (PostgreSQL).
 *
 *   node setup_database.js      # once: schema + admin/doctor/patient accounts
 *   node seed_sample_data.js    # sample doctors, patients, slots, appointments
 *
 * Safe to run more than once: rows are upserted by id, and slot booking
 * counts are recomputed from the appointments at the end.
 *
 * Logins created (all doctors share one password, all patients another):
 *   doctors : <email below> / doctor123
 *   patients: <email below> / patient123
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'src', '.env'), quiet: true });
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const DOCTORS = [
  { id: 'doc-001', name: 'John Doe', email: 'doctor@example.com', dept: 'Cardiology', qual: 'MBBS, MD, DM - Cardiology', exp: 15, gender: 'Male', langs: 'English,Tamil', phone: '9840010001', joined: [3, 2010], schedule: 'Mon-Fri 9AM-5PM' },
  { id: 'doc-002', name: 'Priya Raman', email: 'priya.raman@example.com', dept: 'Pediatrics', qual: 'MBBS, MD - Pediatrics', exp: 12, gender: 'Female', langs: 'English,Tamil,Malayalam', phone: '9840010002', joined: [6, 2012], schedule: 'Mon-Sat 9AM-1PM' },
  { id: 'doc-003', name: 'Arjun Menon', email: 'arjun.menon@example.com', dept: 'General Surgery', qual: 'MBBS, MS - General Surgery', exp: 18, gender: 'Male', langs: 'English,Malayalam', phone: '9840010003', joined: [1, 2008], schedule: 'Mon-Fri 10AM-4PM' },
  { id: 'doc-004', name: 'Lakshmi Narayanan', email: 'lakshmi.n@example.com', dept: 'Gynecology', qual: 'MBBS, MS - Obstetrics & Gynecology', exp: 14, gender: 'Female', langs: 'English,Tamil,Telugu', phone: '9840010004', joined: [9, 2011], schedule: 'Mon-Fri 9AM-5PM' },
  { id: 'doc-005', name: 'Karthik Subramanian', email: 'karthik.s@example.com', dept: 'Ophthalmology', qual: 'MBBS, MS - Ophthalmology', exp: 9, gender: 'Male', langs: 'English,Tamil', phone: '9840010005', joined: [4, 2016], schedule: 'Tue-Sat 9AM-5PM' },
  { id: 'doc-006', name: 'Meera Iyer', email: 'meera.iyer@example.com', dept: 'Critical Medicine', qual: 'MBBS, MD - Anaesthesia, IDCCM', exp: 11, gender: 'Female', langs: 'English,Tamil,Hindi', phone: '9840010006', joined: [7, 2014], schedule: 'Mon-Fri 8AM-4PM' }
];

const PATIENTS = [
  { id: 'pat-001', name: 'Patient User', email: 'patient@example.com', gender: 'Male', dob: '1990-05-14', phone: '9790020001', city: 'Coimbatore', blood: 'O+', allergies: 'None', chronic: 'None' },
  { id: 'pat-002', name: 'Anitha Krishnan', email: 'anitha.k@example.com', gender: 'Female', dob: '1985-11-02', phone: '9790020002', city: 'Coimbatore', blood: 'B+', allergies: 'Penicillin', chronic: 'Hypertension' },
  { id: 'pat-003', name: 'Ravi Shankar', email: 'ravi.shankar@example.com', gender: 'Male', dob: '1972-03-21', phone: '9790020003', city: 'Tiruppur', blood: 'A+', allergies: 'None', chronic: 'Type 2 Diabetes' },
  { id: 'pat-004', name: 'Divya Prakash', email: 'divya.p@example.com', gender: 'Female', dob: '1996-08-09', phone: '9790020004', city: 'Coimbatore', blood: 'AB+', allergies: 'Dust', chronic: 'Asthma' },
  { id: 'pat-005', name: 'Suresh Babu', email: 'suresh.babu@example.com', gender: 'Male', dob: '1960-12-30', phone: '9790020005', city: 'Pollachi', blood: 'O-', allergies: 'Sulfa drugs', chronic: 'Coronary artery disease' },
  { id: 'pat-006', name: 'Kavya Murthy', email: 'kavya.m@example.com', gender: 'Female', dob: '2018-02-17', phone: '9790020006', city: 'Coimbatore', blood: 'A-', allergies: 'Peanuts', chronic: 'None' }
];

const TIMES = [['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'], ['14:00', '15:00'], ['15:00', '16:00'], ['16:00', '17:00']];
const MAX_PATIENTS = 3;
const COMMON_PURPOSES = ['Routine check-up', 'Follow-up visit', 'Consultation', 'Prescription renewal', 'Lab report review'];
const DEPT_PURPOSES = {
  'Cardiology': ['Chest pain evaluation', 'Blood pressure review', 'ECG follow-up'],
  'Pediatrics': ['Fever and cough', 'Vaccination', 'Growth check-up'],
  'General Surgery': ['Post-surgery review', 'Hernia consultation', 'Wound dressing check'],
  'Gynecology': ['Pregnancy check-up', 'Annual gynecological exam', 'Menstrual concerns'],
  'Ophthalmology': ['Vision problems', 'Eye pressure test', 'Cataract consultation'],
  'Critical Medicine': ['Post-ICU follow-up', 'Breathing difficulty review', 'Medication review']
};
const purposeFor = (dept) => pick([...COMMON_PURPOSES, ...(DEPT_PURPOSES[dept] || [])]);
const INSURERS = ['Star Health', 'HDFC ERGO', 'ICICI Lombard', null];

// Local YYYY-MM-DD (avoid UTC shifting the date)
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };

// Deterministic pseudo-random so re-runs produce the same data
let seed = 42;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

async function main() {
  const db = new Client({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'doctor_appointment'
  });
  await db.connect();
  console.log('🌱 Seeding sample data...');

  const doctorHash = await bcrypt.hash('doctor123', 10);
  const patientHash = await bcrypt.hash('patient123', 10);

  await db.query('BEGIN');
  try {
    // ---- Doctors (users + doctor profile) ----
    for (const d of DOCTORS) {
      await db.query(
        `INSERT INTO users (id, name, email, password_hash, role, status, department, phone, createdAt)
         VALUES ($1,$2,$3,$4,'DOCTOR','active',$5,$6,NOW())
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, email=EXCLUDED.email, department=EXCLUDED.department, phone=EXCLUDED.phone`,
        [d.id, d.name, d.email, doctorHash, d.dept, d.phone]
      );
      await db.query(
        `INSERT INTO doctor (id, user_id, full_name, qualification, experience, contact_number, department, email, gender,
                             joiningMonth, joiningYear, languages, licence_key, schedule, status, createdBy, created_at)
         VALUES ($1,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'active','admin-001',NOW())
         ON CONFLICT (id) DO UPDATE SET full_name=EXCLUDED.full_name, qualification=EXCLUDED.qualification,
           experience=EXCLUDED.experience, contact_number=EXCLUDED.contact_number, department=EXCLUDED.department,
           email=EXCLUDED.email, gender=EXCLUDED.gender, joiningMonth=EXCLUDED.joiningMonth, joiningYear=EXCLUDED.joiningYear,
           languages=EXCLUDED.languages, licence_key=EXCLUDED.licence_key, schedule=EXCLUDED.schedule`,
        [d.id, d.name, d.qual, d.exp, d.phone, d.dept, d.email, d.gender, d.joined[0], d.joined[1], d.langs,
         `TNMC-${d.id.slice(-3)}${d.joined[1]}`, d.schedule]
      );
    }
    console.log(`✅ ${DOCTORS.length} doctors`);

    // ---- Patients (users + patient profile) ----
    for (const p of PATIENTS) {
      await db.query(
        `INSERT INTO users (id, name, email, password_hash, role, status, phone, createdAt)
         VALUES ($1,$2,$3,$4,'PATIENT','active',$5,NOW())
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, email=EXCLUDED.email, phone=EXCLUDED.phone`,
        [p.id, p.name, p.email, patientHash, p.phone]
      );
      await db.query(
        `INSERT INTO patient (id, user_id, full_name, gender, dateOfBirth, address, city, state, country, zipCode, phone,
                              contact_number, emergencyContact, emergencyPhone, emergencyRelation, preferredLanguage,
                              bloodType, allergies, chronicConditions, currentMedications, profileCompleted,
                              profileCompletionPercentage, registrationDate, status, createdAt, updatedAt)
         VALUES ($1,$1,$2,$3,$4,$5,$6,'Tamil Nadu','India','641001',$7,$7,'Family contact','9790099999','Spouse','Tamil',
                 $8,$9,$10,$11,TRUE,90,NOW(),'active',NOW(),NOW())
         ON CONFLICT (id) DO UPDATE SET full_name=EXCLUDED.full_name, gender=EXCLUDED.gender, dateOfBirth=EXCLUDED.dateOfBirth,
           city=EXCLUDED.city, phone=EXCLUDED.phone, contact_number=EXCLUDED.contact_number, bloodType=EXCLUDED.bloodType,
           allergies=EXCLUDED.allergies, chronicConditions=EXCLUDED.chronicConditions, profileCompleted=TRUE,
           profileCompletionPercentage=90, updatedAt=NOW()`,
        [p.id, p.name, p.gender, p.dob, `${10 + PATIENTS.indexOf(p)}, Gandhi Road`, p.city, p.phone, p.blood,
         p.allergies, p.chronic, p.chronic === 'None' ? 'None' : 'As prescribed']
      );
    }
    console.log(`✅ ${PATIENTS.length} patients`);

    // ---- Slots: 7 days back to 14 days ahead, weekdays only ----
    const slots = [];
    for (let day = -7; day <= 14; day++) {
      const date = addDays(day);
      const dow = date.getDay();
      if (dow === 0 || dow === 6) continue;
      for (const d of DOCTORS) {
        TIMES.forEach(([start, end], i) => {
          slots.push({ id: `slot-${d.id}-${ymd(date)}-${i}`, doctor: d, date: ymd(date), day, start, end });
        });
      }
    }
    for (const s of slots) {
      await db.query(
        `INSERT INTO doctor_slot (id, doctor_id, date, startTime, endTime, maxPatients, maxCapacity, bookedCount, isAvailable, createdAt, updatedAt)
         VALUES ($1,$2,$3,$4,$5,$6,$6,0,TRUE,NOW(),NOW())
         ON CONFLICT (id) DO NOTHING`,
        [s.id, s.doctor.id, s.date, s.start, s.end, MAX_PATIENTS]
      );
    }
    console.log(`✅ ${slots.length} slots (${MAX_PATIENTS} patients each)`);

    // ---- Appointments ----
    const bookedPerSlot = {};
    let count = 0;
    const statusFor = (day) => {
      const r = rand();
      if (day < 0) return r < 0.7 ? 'COMPLETED' : r < 0.85 ? 'CANCELLED' : 'NO_SHOW';
      if (day === 0) return r < 0.6 ? 'CONFIRMED' : 'PENDING';
      return r < 0.5 ? 'CONFIRMED' : r < 0.9 ? 'PENDING' : 'CANCELLED';
    };
    // Start clean: remove appointments made by earlier seed runs (ids 'apt-...').
    // Appointments booked through the app (ids 'APT######') are kept.
    await db.query(`DELETE FROM appointment WHERE id LIKE 'apt-%'`);

    // A patient can be in only one place at a time: track busy date+time,
    // starting with active appointments that already exist.
    const busy = new Set();
    const existing = await db.query(
      `SELECT patientId AS pid, appointmentDate::text AS d, to_char(appointmentTime, 'HH24:MI') AS t
         FROM appointment WHERE status NOT IN ('CANCELLED', 'NO_SHOW')`);
    for (const r of existing.rows) busy.add(`${r.pid}|${r.d}|${r.t}`);

    for (const s of slots) {
      // ~30% of slots get one booking, a few get two
      const n = rand() < 0.3 ? (rand() < 0.25 ? 2 : 1) : 0;
      for (let k = 0; k < n; k++) {
        const free = PATIENTS.filter((pt) => !busy.has(`${pt.id}|${s.date}|${s.start}`));
        if (free.length === 0) break;
        const p = pick(free);
        busy.add(`${p.id}|${s.date}|${s.start}`);
        const status = statusFor(s.day);
        const id = `apt-${s.id.slice(5)}-${k}`;
        await db.query(
          `INSERT INTO appointment (id, patientId, patientName, patientEmail, patientPhone, doctorId, doctorName, doctorEmail,
                                    doctorPhone, doctorSpecialization, slotId, appointmentDate, appointmentTime, duration,
                                    purpose, status, insuranceProvider, notes, createdAt, updatedAt)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,30,$14,$15,$16,$17,NOW(),NOW())
           ON CONFLICT (id) DO NOTHING`,
          [id, p.id, p.name, p.email, p.phone, s.doctor.id, s.doctor.name, s.doctor.email, s.doctor.phone, s.doctor.dept,
           s.id, s.date, s.start, purposeFor(s.doctor.dept), status, pick(INSURERS),
           status === 'COMPLETED' ? 'Patient seen. Advised follow-up if symptoms persist.' : null]
        );
        count++;
      }
    }

    // One reschedule request so the admin reschedule screen has data
    await db.query(
      `UPDATE appointment SET status='RESCHEDULE_REQUESTED', rescheduleStatus='REQUESTED',
              newAppointmentDate = appointmentDate + 1, newAppointmentTime = '11:00',
              notes = 'Patient requested a later date', rescheduleStatusChangedAt = NOW()
       WHERE id = (SELECT id FROM appointment WHERE status='PENDING' AND appointmentDate > CURRENT_DATE ORDER BY id LIMIT 1)
         AND NOT EXISTS (SELECT 1 FROM appointment WHERE rescheduleStatus = 'REQUESTED')`
    );
    console.log(`✅ ${count} appointments`);

    // Keep denormalised doctor/patient names on appointments in sync
    await db.query(`UPDATE appointment a SET doctorName = d.full_name FROM doctor d WHERE d.id = a.doctorId AND a.doctorName IS DISTINCT FROM d.full_name`);
    await db.query(`UPDATE appointment a SET patientName = p.full_name FROM patient p WHERE p.id = a.patientId AND a.patientName IS DISTINCT FROM p.full_name`);

    // ---- Keep slot counters consistent with the appointments ----
    await db.query(`
      UPDATE doctor_slot s SET bookedCount = COALESCE(a.cnt, 0)
      FROM (SELECT ds.id, COUNT(ap.id) AS cnt
            FROM doctor_slot ds
            LEFT JOIN appointment ap ON ap.slotId = ds.id AND ap.status NOT IN ('CANCELLED')
            GROUP BY ds.id) a
      WHERE a.id = s.id`);
    await db.query(`UPDATE doctor_slot SET isAvailable = (bookedCount < maxPatients)`);
    await db.query(`
      UPDATE doctor d SET availableSlots = (
        SELECT COUNT(*) FROM doctor_slot s
        WHERE s.doctor_id = d.id AND s.date >= CURRENT_DATE AND s.isAvailable)`);

    await db.query('COMMIT');
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }

  const summary = await db.query(`
    SELECT 'doctors' AS item, COUNT(*) AS count FROM doctor UNION ALL
    SELECT 'patients', COUNT(*) FROM patient UNION ALL
    SELECT 'slots', COUNT(*) FROM doctor_slot UNION ALL
    SELECT 'appointments', COUNT(*) FROM appointment UNION ALL
    SELECT 'appointments today', COUNT(*) FROM appointment WHERE appointmentDate = CURRENT_DATE`);
  console.table(summary.rows);
  const byStatus = await db.query('SELECT status, COUNT(*) AS count FROM appointment GROUP BY status ORDER BY 2 DESC');
  console.table(byStatus.rows);
  await db.end();
  console.log('🎉 Sample data ready.');
}

main().catch((err) => {
  console.error('❌ Seeding failed:', err.message);
  process.exit(1);
});
