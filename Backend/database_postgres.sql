-- =====================================================
-- DOCTOR APPOINTMENT SYSTEM - PostgreSQL schema
-- Converted from Documentation/COMPLETE_DB_SETUP.sql (MySQL).
--
-- Run against an existing database, e.g.:
--   psql -U postgres -d doctor_appointment -f database_postgres.sql
-- or simply:  node setup_database.js   (creates the DB, loads this file,
--                                      and seeds the default users)
--
-- Notes on the conversion:
--   * Column names are left unquoted (camelCase in this file folds to lower
--     case in PostgreSQL); src/config/database.js maps them back to
--     camelCase in query results.
--   * ENUM -> VARCHAR + CHECK, LONGBLOB -> BYTEA, DATETIME -> TIMESTAMP,
--     AUTO_INCREMENT -> SERIAL, ON UPDATE CURRENT_TIMESTAMP -> trigger,
--     ON DUPLICATE KEY UPDATE -> ON CONFLICT DO UPDATE.
--   * Default users are seeded by setup_database.js (bcrypt hashes are
--     generated there), not by this file.
-- =====================================================

-- =====================================================
-- CORE TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'DOCTOR', 'PATIENT')),
  status VARCHAR(50) DEFAULT 'active',
  mustChangePassword BOOLEAN DEFAULT FALSE,
  department VARCHAR(255),
  phone VARCHAR(20),
  profileImage BYTEA,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS doctor (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL REFERENCES users(id),
  full_name VARCHAR(255) NOT NULL,
  qualification VARCHAR(255),
  experience INT,
  avatar TEXT,
  contact_number VARCHAR(20),
  department VARCHAR(255),
  email VARCHAR(255) NOT NULL,
  gender VARCHAR(20),
  joiningMonth INT,
  joiningYear INT,
  languages VARCHAR(255),
  licence_key VARCHAR(50),
  schedule VARCHAR(255),
  availableSlots INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'active',
  createdBy VARCHAR(50),
  profileImage BYTEA,
  created_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patient (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL REFERENCES users(id),
  full_name VARCHAR(255),
  gender VARCHAR(20),
  dateOfBirth DATE,
  address VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100),
  zipCode VARCHAR(20),
  phone VARCHAR(20),
  contact_number VARCHAR(20),
  emergencyContact VARCHAR(255),
  emergencyPhone VARCHAR(20),
  emergencyRelation VARCHAR(50),
  occupation VARCHAR(100),
  preferredLanguage VARCHAR(50),
  bloodType VARCHAR(10),
  allergies VARCHAR(255),
  chronicConditions VARCHAR(255),
  currentMedications VARCHAR(255),
  previousSurgeries VARCHAR(255),
  familyMedicalHistory VARCHAR(255),
  primaryCarePhysician VARCHAR(255),
  medicalHistory TEXT,
  alcoholConsumption VARCHAR(50),
  smokingStatus VARCHAR(50),
  exerciseFrequency VARCHAR(50),
  profileCompleted BOOLEAN DEFAULT FALSE,
  profileCompletionPercentage INT DEFAULT 0,
  registrationDate TIMESTAMP,
  lastLoginDate TIMESTAMP,
  status VARCHAR(50) DEFAULT 'active',
  token TEXT,
  profileImage BYTEA,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);

CREATE TABLE IF NOT EXISTS doctor_slot (
  id VARCHAR(50) PRIMARY KEY,
  doctor_id VARCHAR(50) NOT NULL REFERENCES doctor(id),
  date DATE NOT NULL,
  startTime TIME NOT NULL,
  endTime TIME NOT NULL,
  maxPatients INT NOT NULL,
  maxCapacity INT,
  bookedCount INT DEFAULT 0,
  isAvailable BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointment (
  id VARCHAR(50) PRIMARY KEY,
  patientId VARCHAR(50) NOT NULL REFERENCES patient(id),
  patientName VARCHAR(255),
  patientEmail VARCHAR(255),
  patientPhone VARCHAR(20),
  doctorId VARCHAR(50) NOT NULL REFERENCES doctor(id),
  doctorName VARCHAR(255),
  doctorEmail VARCHAR(255),
  doctorPhone VARCHAR(20),
  doctorSpecialization VARCHAR(255),
  slotId VARCHAR(50) NOT NULL REFERENCES doctor_slot(id),
  appointmentDate DATE NOT NULL,
  appointmentTime TIME NOT NULL,
  duration INT,
  purpose VARCHAR(255),
  status VARCHAR(30) NOT NULL CHECK (status IN ('PENDING','CONFIRMED','CANCELLED','COMPLETED','NO_SHOW','RESCHEDULE_REQUESTED')),
  insuranceProvider VARCHAR(255),
  patientIdNumber VARCHAR(50),
  notes TEXT,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP,
  doctorAvatar TEXT,
  rescheduleStatus VARCHAR(20) CHECK (rescheduleStatus IN ('SUCCESSFUL','REJECTED','REQUESTED')),
  newAppointmentDate DATE,
  newAppointmentTime TIME,
  rescheduleStatusChangedAt TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_session (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL REFERENCES users(id),
  jwt_token TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP
);

-- Used by the admin "send message to patient" feature (was missing from the MySQL script)
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  sender_id VARCHAR(50) REFERENCES users(id),
  receiver_id VARCHAR(50),
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- PATIENT MEDICAL DOCUMENTS
-- Uploaded by patients (lab reports, scans, prescriptions...). Visible only to
-- the patient and to doctors the patient has booked with — never to admins.
-- =====================================================

CREATE TABLE IF NOT EXISTS medical_document (
  id VARCHAR(50) PRIMARY KEY,
  patient_id VARCHAR(50) NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
  uploaded_by VARCHAR(50) NOT NULL REFERENCES users(id),
  title VARCHAR(200) NOT NULL,
  doc_type VARCHAR(30) NOT NULL CHECK (doc_type IN
    ('LAB_REPORT','SCAN_REPORT','PRESCRIPTION','DISCHARGE_SUMMARY','VACCINATION','OTHER')),
  record_date DATE,                 -- date of the test/visit, not the upload
  source VARCHAR(200),              -- hospital, lab or doctor that produced it
  note TEXT,
  appointment_id VARCHAR(50) REFERENCES appointment(id) ON DELETE SET NULL,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL CHECK (mime_type IN ('application/pdf','image/jpeg','image/png')),
  size_bytes INT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  file_data BYTEA NOT NULL,
  consent_given_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_medical_document_patient ON medical_document(patient_id, record_date DESC);

-- Who opened which document, and when (shown to the patient). Entries are kept
-- after a document is deleted, so the patient and title are copied in.
CREATE TABLE IF NOT EXISTS medical_document_access_log (
  id SERIAL PRIMARY KEY,
  document_id VARCHAR(50) REFERENCES medical_document(id) ON DELETE SET NULL,
  patient_id VARCHAR(50) NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
  document_title VARCHAR(200) NOT NULL,
  viewer_id VARCHAR(50) NOT NULL REFERENCES users(id),
  viewer_role VARCHAR(20) NOT NULL,
  action VARCHAR(20) NOT NULL CHECK (action IN ('VIEW','DOWNLOAD','UPLOAD','DELETE')),
  accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_medical_document_access_patient ON medical_document_access_log(patient_id, accessed_at DESC);

-- =====================================================
-- CLINICAL DATA: VITALS, LAB RESULTS, PRESCRIPTIONS
-- Recorded by the treating doctor (or self-reported by the patient for vitals
-- and lab results). Readable by the patient and doctors who treat them.
-- Never by admins.
-- =====================================================

-- Vital signs. Each row is one measurement session; any subset of values.
CREATE TABLE IF NOT EXISTS patient_vital (
  id VARCHAR(50) PRIMARY KEY,
  patient_id VARCHAR(50) NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
  appointment_id VARCHAR(50) REFERENCES appointment(id) ON DELETE SET NULL,
  recorded_by VARCHAR(50) NOT NULL REFERENCES users(id),
  source VARCHAR(10) NOT NULL CHECK (source IN ('DOCTOR', 'PATIENT')),
  measured_at TIMESTAMP NOT NULL,
  systolic_bp INT CHECK (systolic_bp BETWEEN 50 AND 260),
  diastolic_bp INT CHECK (diastolic_bp BETWEEN 30 AND 160),
  pulse INT CHECK (pulse BETWEEN 20 AND 250),
  temperature_c NUMERIC(4,1) CHECK (temperature_c BETWEEN 30 AND 45),
  spo2 INT CHECK (spo2 BETWEEN 50 AND 100),
  respiratory_rate INT CHECK (respiratory_rate BETWEEN 5 AND 80),
  weight_kg NUMERIC(5,1) CHECK (weight_kg BETWEEN 0.5 AND 400),
  height_cm NUMERIC(5,1) CHECK (height_cm BETWEEN 30 AND 250),
  blood_sugar_mg_dl INT CHECK (blood_sugar_mg_dl BETWEEN 20 AND 800),
  sugar_context VARCHAR(10) CHECK (sugar_context IN ('FASTING', 'RANDOM', 'POST_MEAL')),
  note VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK ((systolic_bp IS NULL) = (diastolic_bp IS NULL)),          -- BP comes as a pair
  CHECK (systolic_bp IS NULL OR systolic_bp > diastolic_bp),
  CHECK (blood_sugar_mg_dl IS NULL OR sugar_context IS NOT NULL),
  CHECK (COALESCE(systolic_bp, pulse, spo2, respiratory_rate, blood_sugar_mg_dl) IS NOT NULL
         OR COALESCE(temperature_c, weight_kg, height_cm) IS NOT NULL)  -- at least one value
);
CREATE INDEX IF NOT EXISTS idx_patient_vital_patient ON patient_vital(patient_id, measured_at DESC);

-- Fixed catalog of lab tests: one unit per test, general adult reference range
-- (labs differ slightly; used for flagging trends, not for diagnosis).
CREATE TABLE IF NOT EXISTS lab_test (
  code VARCHAR(30) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(30) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  ref_low NUMERIC(10,2),
  ref_high NUMERIC(10,2),
  display_order INT NOT NULL
);

INSERT INTO lab_test (code, name, category, unit, ref_low, ref_high, display_order) VALUES
  ('HBA1C',            'HbA1c',                          'Diabetes',  '%',            4.0,   5.6,  10),
  ('FASTING_GLUCOSE',  'Fasting blood glucose',          'Diabetes',  'mg/dL',        70,    99,   11),
  ('PP_GLUCOSE',       'Post-meal (2 h) blood glucose',  'Diabetes',  'mg/dL',        70,    139,  12),
  ('TOTAL_CHOLESTEROL','Total cholesterol',              'Lipids',    'mg/dL',        NULL,  199,  20),
  ('LDL',              'LDL cholesterol',                'Lipids',    'mg/dL',        NULL,  99,   21),
  ('HDL',              'HDL cholesterol',                'Lipids',    'mg/dL',        40,    NULL, 22),
  ('TRIGLYCERIDES',    'Triglycerides',                  'Lipids',    'mg/dL',        NULL,  149,  23),
  ('CREATININE',       'Serum creatinine',               'Kidney',    'mg/dL',        0.6,   1.3,  30),
  ('EGFR',             'eGFR',                           'Kidney',    'mL/min/1.73m²',60,    NULL, 31),
  ('BUN',              'Blood urea nitrogen',            'Kidney',    'mg/dL',        7,     20,   32),
  ('URIC_ACID',        'Uric acid',                      'Kidney',    'mg/dL',        3.5,   7.2,  33),
  ('SODIUM',           'Sodium',                         'Electrolytes','mmol/L',     135,   145,  40),
  ('POTASSIUM',        'Potassium',                      'Electrolytes','mmol/L',     3.5,   5.0,  41),
  ('ALT',              'ALT (SGPT)',                     'Liver',     'U/L',          7,     56,   50),
  ('AST',              'AST (SGOT)',                     'Liver',     'U/L',          10,    40,   51),
  ('HEMOGLOBIN',       'Hemoglobin',                     'Blood',     'g/dL',         12.0,  17.5, 60),
  ('TSH',              'TSH',                            'Thyroid',   'mIU/L',        0.4,   4.0,  70),
  ('VITAMIN_D',        'Vitamin D (25-OH)',              'Vitamins',  'ng/mL',        30,    100,  80),
  ('VITAMIN_B12',      'Vitamin B12',                    'Vitamins',  'pg/mL',        200,   900,  81)
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, unit = EXCLUDED.unit,
  ref_low = EXCLUDED.ref_low, ref_high = EXCLUDED.ref_high, display_order = EXCLUDED.display_order;

-- One lab value per row, so each test can be charted over time.
CREATE TABLE IF NOT EXISTS lab_result (
  id VARCHAR(50) PRIMARY KEY,
  patient_id VARCHAR(50) NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
  test_code VARCHAR(30) NOT NULL REFERENCES lab_test(code),
  value NUMERIC(10,2) NOT NULL CHECK (value >= 0),
  test_date DATE NOT NULL,
  lab_name VARCHAR(200),
  appointment_id VARCHAR(50) REFERENCES appointment(id) ON DELETE SET NULL,
  document_id VARCHAR(50) REFERENCES medical_document(id) ON DELETE SET NULL,  -- the uploaded report, if any
  recorded_by VARCHAR(50) NOT NULL REFERENCES users(id),
  source VARCHAR(10) NOT NULL CHECK (source IN ('DOCTOR', 'PATIENT')),
  note VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_lab_result_patient ON lab_result(patient_id, test_code, test_date DESC);

-- A doctor's prescription for one appointment (with the diagnosis for that visit).
-- Prescriptions are never deleted, only cancelled, so the history stays complete.
CREATE TABLE IF NOT EXISTS prescription (
  id VARCHAR(50) PRIMARY KEY,
  appointment_id VARCHAR(50) NOT NULL REFERENCES appointment(id),
  patient_id VARCHAR(50) NOT NULL REFERENCES patient(id) ON DELETE CASCADE,
  doctor_id VARCHAR(50) NOT NULL REFERENCES doctor(id),
  diagnosis VARCHAR(500) NOT NULL,
  advice TEXT,
  follow_up_date DATE,
  status VARCHAR(10) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CANCELLED')),
  cancelled_reason VARCHAR(300),
  cancelled_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- At most one active prescription per appointment (to change it: cancel, then prescribe again)
CREATE UNIQUE INDEX IF NOT EXISTS uq_prescription_active_per_appointment
  ON prescription(appointment_id) WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_prescription_patient ON prescription(patient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS prescription_item (
  id SERIAL PRIMARY KEY,
  prescription_id VARCHAR(50) NOT NULL REFERENCES prescription(id) ON DELETE CASCADE,
  position INT NOT NULL,
  medicine_name VARCHAR(120) NOT NULL,
  strength VARCHAR(50),                           -- e.g. 500 mg
  dosage_form VARCHAR(15) NOT NULL CHECK (dosage_form IN
    ('TABLET','CAPSULE','SYRUP','INJECTION','DROPS','CREAM','INHALER','OTHER')),
  dose VARCHAR(50) NOT NULL,                      -- e.g. 1 tablet, 5 ml
  frequency VARCHAR(10) NOT NULL CHECK (frequency IN ('OD','BD','TDS','QID','HS','SOS','WEEKLY','STAT')),
  timing VARCHAR(12) NOT NULL DEFAULT 'ANY' CHECK (timing IN ('BEFORE_FOOD','AFTER_FOOD','WITH_FOOD','ANY')),
  duration_days INT CHECK (duration_days BETWEEN 1 AND 365),   -- NULL = ongoing
  instructions VARCHAR(300)
);
CREATE INDEX IF NOT EXISTS idx_prescription_item_rx ON prescription_item(prescription_id, position);

-- =====================================================
-- CONTENT MANAGEMENT TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS homepage_content (
  id VARCHAR(50) PRIMARY KEY,
  section_name VARCHAR(100) NOT NULL UNIQUE,
  title VARCHAR(255),
  content TEXT,
  subtitle VARCHAR(255),
  description TEXT,
  button_text VARCHAR(100),
  button_link VARCHAR(255),
  image_url TEXT,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS homepage_banners (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  subtitle VARCHAR(255),
  description TEXT,
  image_url TEXT NOT NULL,
  button_text VARCHAR(100),
  button_link VARCHAR(255),
  display_order INT DEFAULT 0,
  status VARCHAR(10) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS legacy_items (
  id VARCHAR(50) PRIMARY KEY,
  icon_class VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS specialties (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  icon_class VARCHAR(100),
  gradient_from VARCHAR(50),
  gradient_to VARCHAR(50),
  hover_color VARCHAR(50),
  text_color VARCHAR(50),
  secondary_icon VARCHAR(100),
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_info (
  id VARCHAR(50) PRIMARY KEY,
  contact_type VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(255),
  value TEXT NOT NULL,
  icon_class VARCHAR(100),
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- updated_at = CURRENT_TIMESTAMP on every UPDATE (MySQL: ON UPDATE CURRENT_TIMESTAMP)
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['homepage_content','homepage_banners','legacy_items','specialties','contact_info'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$s', t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$s FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;

-- =====================================================
-- DEFAULT CONTENT
-- =====================================================

INSERT INTO homepage_content (id, section_name, title, content) VALUES
('about-001', 'about', 'ABOUT US', E'StreamHawkX Hospital, located in the heart of Coimbatore, was established in the year 2000 by the Tamil Nadu Government Charitable Trust with the noble mission of providing specialized medical care for women and children. Over the years, this esteemed institution has evolved into a multispecialty healthcare center, offering a comprehensive range of medical services under one roof.\n\nFrom its humble beginnings as a dedicated facility for maternal and pediatric care, StreamHawkX Hospital has expanded its expertise across multiple medical disciplines, ensuring high-quality treatment and compassionate healthcare for patients of all ages. The hospital is equipped with state-of-the-art medical technology, modern infrastructure, and a team of highly qualified doctors, surgeons, and healthcare professionals committed to delivering excellence in patient care.')
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content;

INSERT INTO homepage_content (id, section_name, title) VALUES
('legacy-001', 'legacy', 'A LEGACY OF TRUST, VALUE AND REPUTATION')
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;

INSERT INTO legacy_items (id, icon_class, title, description, display_order) VALUES
('legacy-item-001', 'fas fa-history', '24+ Years of Service', 'Comprehensive healthcare and medical services provided to the Coimbatore community for over two decades', 1),
('legacy-item-002', 'fas fa-eye', '1+ Visionary', 'Focused on a mission to make healthcare accessible, affordable, and reliable to everyone', 2),
('legacy-item-003', 'fas fa-building', '32+ Departments', 'Comprehensive multidisciplinary healthcare with specialists across all major medical fields', 3)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

INSERT INTO homepage_content (id, section_name, title, content) VALUES
('specialties-001', 'specialties', 'OUR SPECIALTIES', 'StreamHawkX Hospital offers a comprehensive range of medical specialties with cutting-edge technology and world-class healthcare professionals. Experience excellence in every aspect of your healthcare journey.')
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, content = EXCLUDED.content;

INSERT INTO specialties (id, title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order) VALUES
('specialty-001', 'Critical Medicine', 'Our intensive care unit provides 24/7 monitoring and treatment for critically ill patients with state-of-the-art equipment and specialized medical team.', 'fas fa-hands-helping', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-heartbeat', 1),
('specialty-002', 'Cardiology', 'Advanced cardiac care center offering comprehensive heart health services including diagnostics, treatment, and preventive care using cutting-edge technology.', 'fas fa-heartbeat', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-heart', 2),
('specialty-003', 'General Surgery', 'Comprehensive surgical services including minimally invasive procedures, advanced laparoscopic surgery, and specialized operations with experienced surgeons.', 'fas fa-procedures', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-surgical-tools', 3),
('specialty-004', 'Pediatrics', 'Specialized healthcare for infants, children, and adolescents with child-friendly environment and pediatric specialists dedicated to young patients.', 'fas fa-baby', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-child', 4),
('specialty-005', 'Gynecology', 'Comprehensive women''s health services including obstetrics, gynecology, and maternal care with experienced female specialists and modern facilities.', 'fas fa-female', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-venus', 5),
('specialty-006', 'Ophthalmology', 'Advanced eye care services including cataract surgery, retinal treatments, and comprehensive vision care with state-of-the-art diagnostic equipment.', 'fas fa-eye', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-glasses', 6)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

INSERT INTO homepage_content (id, section_name, title, subtitle, description, button_text) VALUES
('find-doctor-001', 'find-doctor', 'Avoid Hassles & Delays', 'Have StreamHawk Online Service better and quicker!', 'Don''t worry! Find your doctor online! Book as you wish with ease. We offer you a free channel to service, make your appointment now.', 'Find Doctors')
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, subtitle = EXCLUDED.subtitle, description = EXCLUDED.description;

INSERT INTO contact_info (id, contact_type, title, value, icon_class, display_order) VALUES
('contact-001', 'emergency_phone', 'Emergency Contact', '999-999-1234', 'fas fa-phone', 1),
('contact-002', 'hospital_address', 'Hospital Address', '123, Main Street, Coimbatore, India, PIN-641001', 'fas fa-map-marker-alt', 2)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, value = EXCLUDED.value;

INSERT INTO homepage_banners (id, title, subtitle, description, image_url, button_text, button_link, display_order) VALUES
('banner-001', 'Experience Unmatched Excellence at StreamHawkX Hospital', 'India''s Premier Medical Destination', 'Discover world-class healthcare services and compassionate care in the heart of Coimbatore. Our dedicated team of specialists ensures every patient receives personalized attention and state-of-the-art treatment.', '/assets/banner-1.jpg', 'Learn More', '#', 1),
('banner-002', 'Round-the-Clock Emergency Medical Services', 'Immediate Assistance When Every Second Counts', 'Our responsive emergency care team is equipped to handle critical situations with speed and precision. Experience care that not only saves lives but also restores hope during urgent moments.', '/assets/banner-2.jpg', 'Emergency Info', '#', 2)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, subtitle = EXCLUDED.subtitle, description = EXCLUDED.description;
