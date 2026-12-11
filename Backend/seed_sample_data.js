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

// ---------------------------------------------------------------------------
// Clinical sample data: vitals, lab results and prescriptions.
// Each patient has a profile consistent with their recorded conditions, with
// some deliberate trends (e.g. Ravi's HbA1c rising) for the analytics step.
// All rows get ids starting 'seed-' so re-running replaces them.
// ---------------------------------------------------------------------------
const MED = {
  amlodipine:   { medicineName: 'Amlodipine', strength: '5 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'OD', timing: 'AFTER_FOOD', durationDays: 30 },
  telmisartan:  { medicineName: 'Telmisartan', strength: '40 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'OD', timing: 'BEFORE_FOOD', durationDays: 30 },
  metformin:    { medicineName: 'Metformin', strength: '500 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'BD', timing: 'AFTER_FOOD', durationDays: 90 },
  glimepiride:  { medicineName: 'Glimepiride', strength: '1 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'OD', timing: 'BEFORE_FOOD', durationDays: 90, instructions: 'Before breakfast' },
  atorvastatin: { medicineName: 'Atorvastatin', strength: '20 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'HS', timing: 'ANY', durationDays: null },
  aspirin:      { medicineName: 'Aspirin', strength: '75 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'OD', timing: 'AFTER_FOOD', durationDays: null },
  metoprolol:   { medicineName: 'Metoprolol', strength: '25 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'BD', timing: 'AFTER_FOOD', durationDays: 30 },
  salbutamol:   { medicineName: 'Salbutamol', strength: '100 mcg', dosageForm: 'INHALER', dose: '2 puffs', frequency: 'SOS', timing: 'ANY', durationDays: null, instructions: 'When breathless' },
  budesonide:   { medicineName: 'Budesonide + Formoterol', strength: '200/6 mcg', dosageForm: 'INHALER', dose: '1 puff', frequency: 'BD', timing: 'ANY', durationDays: 60, instructions: 'Rinse mouth after use' },
  vitaminD:     { medicineName: 'Cholecalciferol', strength: '60,000 IU', dosageForm: 'CAPSULE', dose: '1 capsule', frequency: 'WEEKLY', timing: 'AFTER_FOOD', durationDays: 56, instructions: 'With milk' },
  vitaminB12:   { medicineName: 'Methylcobalamin', strength: '1500 mcg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'OD', timing: 'AFTER_FOOD', durationDays: 60 },
  paracetamol:  { medicineName: 'Paracetamol', strength: '500 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'SOS', timing: 'AFTER_FOOD', durationDays: 5, instructions: 'For fever or pain, max 4 a day' },
  paraSyrup:    { medicineName: 'Paracetamol syrup', strength: '250 mg/5 ml', dosageForm: 'SYRUP', dose: '5 ml', frequency: 'TDS', timing: 'AFTER_FOOD', durationDays: 3 },
  eyeDrops:     { medicineName: 'Carboxymethylcellulose 0.5%', strength: null, dosageForm: 'DROPS', dose: '1 drop each eye', frequency: 'QID', timing: 'ANY', durationDays: 30 },
  ferrous:      { medicineName: 'Ferrous ascorbate', strength: '100 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'OD', timing: 'AFTER_FOOD', durationDays: 60 },
  pantoprazole: { medicineName: 'Pantoprazole', strength: '40 mg', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'OD', timing: 'BEFORE_FOOD', durationDays: 14 }
};

// Profiles: usual values, change per 90 days (trend), regular doctor, and the plan they get
const PROFILES = {
  'pat-001': { doctor: 'doc-003', height: 175, weight: 72, sys: 118, dia: 76, pulse: 72, spo2: 98, sugar: 92,
               trend: {}, diagnosis: 'Routine health check; no active illness', meds: ['paracetamol'], advice: 'Regular exercise, balanced diet.',
               labs: { FASTING_GLUCOSE: 90, TOTAL_CHOLESTEROL: 180, LDL: 105, HDL: 48, TRIGLYCERIDES: 130, HEMOGLOBIN: 14.6, TSH: 2.1, VITAMIN_D: 32 } },
  'pat-002': { doctor: 'doc-001', height: 158, weight: 66, sys: 140, dia: 90, pulse: 80, spo2: 98, sugar: 98,
               trend: { sys: 6, dia: 3, weight: 0.8 }, diagnosis: 'Essential hypertension (uncontrolled); vitamin D deficiency',
               meds: ['telmisartan', 'amlodipine', 'vitaminD'], advice: 'Salt under 5 g a day, home BP log twice daily, 30 min walk.',
               labs: { TOTAL_CHOLESTEROL: 215, LDL: 132, HDL: 44, TRIGLYCERIDES: 168, CREATININE: 0.8, POTASSIUM: 4.3, SODIUM: 139, VITAMIN_D: 17 },
               labTrend: { VITAMIN_D: 0.5, LDL: 3 } },
  'pat-003': { doctor: 'doc-006', height: 170, weight: 84, sys: 132, dia: 84, pulse: 78, spo2: 97, sugar: 135,
               trend: { sugar: 12, weight: 1.2 }, diagnosis: 'Type 2 diabetes mellitus (worsening control)',
               meds: ['metformin', 'glimepiride'], advice: 'Low-sugar diet, avoid sweets and white rice excess, check feet daily.',
               labs: { HBA1C: 6.8, FASTING_GLUCOSE: 128, PP_GLUCOSE: 182, CREATININE: 1.0, EGFR: 88, TOTAL_CHOLESTEROL: 205, LDL: 124, TRIGLYCERIDES: 190 },
               labTrend: { HBA1C: 0.55, FASTING_GLUCOSE: 12, PP_GLUCOSE: 18, CREATININE: 0.1, EGFR: -6 } },
  'pat-004': { doctor: 'doc-006', height: 162, weight: 55, sys: 112, dia: 72, pulse: 84, spo2: 96, sugar: 88,
               trend: {}, diagnosis: 'Bronchial asthma (mild persistent); vitamin B12 deficiency',
               meds: ['budesonide', 'salbutamol', 'vitaminB12'], advice: 'Avoid dust and smoke; carry the reliever inhaler.',
               labs: { HEMOGLOBIN: 12.2, VITAMIN_B12: 175, VITAMIN_D: 26, TSH: 1.8 }, labTrend: { VITAMIN_B12: 15 } },
  'pat-005': { doctor: 'doc-001', height: 168, weight: 78, sys: 134, dia: 84, pulse: 66, spo2: 97, sugar: 104,
               trend: { sys: 5, dia: 3 }, diagnosis: 'Coronary artery disease; dyslipidaemia; rising blood pressure',
               meds: ['atorvastatin', 'aspirin', 'metoprolol'], advice: 'Low-fat diet, no smoking, report chest pain at once.',
               labs: { TOTAL_CHOLESTEROL: 232, LDL: 152, HDL: 38, TRIGLYCERIDES: 178, CREATININE: 1.1, POTASSIUM: 4.6, ALT: 34 },
               labTrend: { LDL: -11, TOTAL_CHOLESTEROL: -12, ALT: 2 } },
  'pat-006': { child: true, doctor: 'doc-002', height: 128, weight: 26, sys: 100, dia: 64, pulse: 92, spo2: 99, sugar: 90, temp: 38.4,
               trend: { weight: 0.5, height: 1.2 }, diagnosis: 'Viral fever', meds: ['paraSyrup'], advice: 'Plenty of fluids, rest; return if fever lasts over 3 days.',
               labs: { HEMOGLOBIN: 11.6 } }
};

// What other departments prescribe at a visit
const DEPT_PLANS = {
  'Ophthalmology': { diagnosis: 'Dry eye syndrome', meds: ['eyeDrops'], advice: 'Limit screen time; blink often.' },
  'Gynecology': { diagnosis: 'Iron deficiency (mild)', meds: ['ferrous'], advice: 'Iron-rich diet: greens, dates, jaggery.' },
  'General Surgery': { diagnosis: 'Post-procedure review; gastritis', meds: ['pantoprazole', 'paracetamol'], advice: 'Keep the wound dry; light meals.' },
  'Pediatrics': { diagnosis: 'Viral fever', meds: ['paraSyrup'], advice: 'Fluids and rest.' },
  'Cardiology': { diagnosis: 'Palpitations under evaluation', meds: ['metoprolol'], advice: 'Reduce caffeine.' },
  'Critical Medicine': { diagnosis: 'Acute febrile illness', meds: ['paracetamol'], advice: 'Fluids, rest, review if worse.' }
};

async function seedClinical(db) {
  const r = (n, spread) => Math.round((n + (rand() - 0.5) * 2 * spread) * 10) / 10;
  const vitals = [];
  const labs = [];
  const prescriptions = [];
  const items = [];

  // vitals for one profile at a given day offset (negative = past)
  const vitalAt = (pid, p, daysAgo) => {
    // Trend value grows linearly from 9 months ago (0) to today (3 x per-quarter change)
    const q = (key) => (p.trend[key] || 0) * ((270 + daysAgo) / 90);
    const sys = Math.round(r(p.sys + q('sys'), 4));
    const dia = Math.min(Math.round(r(p.dia + q('dia'), 3)), sys - 20);
    return {
      systolic_bp: sys, diastolic_bp: dia, pulse: Math.round(r(p.pulse, 5)), spo2: Math.min(100, Math.round(r(p.spo2, 1))),
      temperature_c: p.temp && daysAgo > -10 ? p.temp : r(36.8, 0.3),
      weight_kg: r(p.weight + q('weight'), 0.4), height_cm: Math.round((p.height + q('height')) * 10) / 10,
      blood_sugar_mg_dl: Math.round(r(p.sugar + q('sugar'), 6)), sugar_context: 'FASTING'
    };
  };

  // 1) Earlier check-ups (9, 6 and 3 months ago) by the regular doctor, so trends are visible
  for (const [pid, p] of Object.entries(PROFILES)) {
    for (const daysAgo of [-270, -180, -90]) {
      const at = addDays(daysAgo); at.setHours(10, 30, 0, 0);
      vitals.push({ id: `seed-vit-${pid}-${-daysAgo}`, patient_id: pid, appointment_id: null, recorded_by: p.doctor, source: 'DOCTOR',
                    measured_at: at.toISOString(), note: 'Routine check-up', ...vitalAt(pid, p, daysAgo) });
    }
  }

  // 2) Lab history every 3 months (9 months ago to 2 weeks ago), with trends
  for (const [pid, p] of Object.entries(PROFILES)) {
    [-270, -180, -90, -14].forEach((daysAgo, i) => {
      for (const [code, base] of Object.entries(p.labs)) {
        const step = (p.labTrend && p.labTrend[code]) || 0;
        let value = base + step * i;
        value = code === 'HBA1C' || code === 'CREATININE' || code === 'HEMOGLOBIN' || code === 'TSH' || code === 'POTASSIUM'
          ? Math.round(r(value, base * 0.015) * 10) / 10 : Math.round(r(value, Math.max(1, base * 0.03)));
        labs.push({ id: `seed-lab-${pid}-${code}-${-daysAgo}`, patient_id: pid, test_code: code, value: Math.max(0, value),
                    test_date: ymd(addDays(daysAgo)), lab_name: pick(['City Diagnostics', 'Coimbatore Lab Services', 'StreamHawkX Hospital Lab']),
                    recorded_by: p.doctor, source: 'DOCTOR' });
      }
    });
  }
  // A home sugar log from Ravi, and a home BP reading from Anitha (self-reported)
  for (const [pid, extra] of [['pat-003', { blood_sugar_mg_dl: 182, sugar_context: 'FASTING' }], ['pat-002', { systolic_bp: 158, diastolic_bp: 98 }]]) {
    const at = addDays(-3); at.setHours(7, 15, 0, 0);
    vitals.push({ id: `seed-vit-${pid}-home`, patient_id: pid, appointment_id: null, recorded_by: pid, source: 'PATIENT',
                  measured_at: at.toISOString(), note: 'Home reading', ...extra });
  }

  // 3) Each completed visit: vitals + a prescription from that visit's doctor
  const visits = (await db.query(
    `SELECT a.id, a.patientId AS pid, a.doctorId AS did, d.department AS dept,
            a.appointmentDate::text AS d, a.appointmentTime::text AS t
       FROM appointment a JOIN doctor d ON d.id = a.doctorId
      WHERE a.status = 'COMPLETED' AND a.id LIKE 'apt-%' ORDER BY a.appointmentDate, a.appointmentTime`)).rows;
  for (const v of visits) {
    const p = PROFILES[v.pid];
    if (!p) continue;
    const daysAgo = Math.round((new Date(v.d) - addDays(0)) / 86400000);
    vitals.push({ id: `seed-vit-${v.id}`, patient_id: v.pid, appointment_id: v.id, recorded_by: v.did, source: 'DOCTOR',
                  measured_at: new Date(`${v.d}T${v.t}`).toISOString(), note: null, ...vitalAt(v.pid, p, daysAgo) });

    const plan = v.did === p.doctor ? p : (DEPT_PLANS[v.dept] || DEPT_PLANS['Critical Medicine']);
    const rxId = `seed-rx-${v.id}`;
    prescriptions.push({ id: rxId, appointment_id: v.id, patient_id: v.pid, doctor_id: v.did, diagnosis: plan.diagnosis,
                         advice: plan.advice, follow_up_date: null });
    // Children get syrups; adults get the tablet form
    const meds = plan.meds.map(m => (m === 'paraSyrup' && !p.child) ? 'paracetamol' : m);
    meds.forEach((m, i) => items.push({ prescription_id: rxId, position: i + 1, strength: null, instructions: null, ...MED[m],
      medicine_name: MED[m].medicineName, dosage_form: MED[m].dosageForm, duration_days: MED[m].durationDays }));
  }

  // Bulk inserts (json_to_recordset keeps each to one statement)
  await db.query(
    `INSERT INTO patient_vital (id, patient_id, appointment_id, recorded_by, source, measured_at, systolic_bp, diastolic_bp, pulse,
        temperature_c, spo2, weight_kg, height_cm, blood_sugar_mg_dl, sugar_context, note)
     SELECT id, patient_id, appointment_id, recorded_by, source, measured_at, systolic_bp, diastolic_bp, pulse,
            temperature_c, spo2, weight_kg, height_cm, blood_sugar_mg_dl, sugar_context, note
       FROM json_to_recordset($1::json) AS x(id text, patient_id text, appointment_id text, recorded_by text, source text,
            measured_at timestamptz, systolic_bp int, diastolic_bp int, pulse int, temperature_c numeric, spo2 int,
            weight_kg numeric, height_cm numeric, blood_sugar_mg_dl int, sugar_context text, note text)`, [JSON.stringify(vitals)]);
  await db.query(
    `INSERT INTO lab_result (id, patient_id, test_code, value, test_date, lab_name, recorded_by, source)
     SELECT id, patient_id, test_code, value, test_date, lab_name, recorded_by, source
       FROM json_to_recordset($1::json) AS x(id text, patient_id text, test_code text, value numeric, test_date date,
            lab_name text, recorded_by text, source text)`, [JSON.stringify(labs)]);
  await db.query(
    `INSERT INTO prescription (id, appointment_id, patient_id, doctor_id, diagnosis, advice, follow_up_date)
     SELECT id, appointment_id, patient_id, doctor_id, diagnosis, advice, follow_up_date
       FROM json_to_recordset($1::json) AS x(id text, appointment_id text, patient_id text, doctor_id text,
            diagnosis text, advice text, follow_up_date date)`, [JSON.stringify(prescriptions)]);
  await db.query(
    `INSERT INTO prescription_item (prescription_id, position, medicine_name, strength, dosage_form, dose, frequency, timing, duration_days, instructions)
     SELECT prescription_id, position, medicine_name, strength, dosage_form, dose, frequency, timing, duration_days, instructions
       FROM json_to_recordset($1::json) AS x(prescription_id text, position int, medicine_name text, strength text,
            dosage_form text, dose text, frequency text, timing text, duration_days int, instructions text)`, [JSON.stringify(items)]);
  console.log(`✅ ${vitals.length} vital readings, ${labs.length} lab results, ${prescriptions.length} prescriptions (${items.length} medicines)`);
}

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
    // Clinical records made by earlier seed runs (ids 'seed-...'), and any
    // prescription attached to a sample appointment, must go first: prescriptions
    // reference appointments.
    await db.query(`DELETE FROM prescription WHERE id LIKE 'seed-%' OR appointment_id LIKE 'apt-%'`);
    await db.query(`DELETE FROM lab_result WHERE id LIKE 'seed-%'`);
    await db.query(`DELETE FROM patient_vital WHERE id LIKE 'seed-%'`);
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

    await seedClinical(db);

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
