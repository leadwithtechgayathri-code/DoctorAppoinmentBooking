-- =====================================================
-- COMPLETE DATABASE SETUP FOR DOCTOR APPOINTMENT SYSTEM
-- =====================================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS doctor_appointment;
USE doctor_appointment;

-- =====================================================
-- CORE TABLES
-- =====================================================

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'DOCTOR', 'PATIENT') NOT NULL,
  status VARCHAR(50) DEFAULT 'active',
  mustChangePassword BOOLEAN DEFAULT FALSE,
  department VARCHAR(255),
  phone VARCHAR(20),
  profileImage LONGBLOB,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Doctor table
CREATE TABLE IF NOT EXISTS doctor (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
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
  profileImage LONGBLOB,
  created_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Patient table
CREATE TABLE IF NOT EXISTS patient (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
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
  registrationDate DATETIME,
  lastLoginDate DATETIME,
  status VARCHAR(50) DEFAULT 'active',
  token TEXT,
  profileImage LONGBLOB,
  createdAt DATETIME,
  updatedAt DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Doctor slot table
CREATE TABLE IF NOT EXISTS doctor_slot (
  id VARCHAR(50) PRIMARY KEY,
  doctor_id VARCHAR(50) NOT NULL,
  date DATE NOT NULL,
  startTime TIME NOT NULL,
  endTime TIME NOT NULL,
  maxPatients INT NOT NULL,
  maxCapacity INT,
  bookedCount INT DEFAULT 0,
  isAvailable BOOLEAN DEFAULT TRUE,
  createdAt DATETIME,
  updatedAt DATETIME,
  FOREIGN KEY (doctor_id) REFERENCES doctor(id)
);

-- Appointment table
CREATE TABLE IF NOT EXISTS appointment (
  id VARCHAR(50) PRIMARY KEY,
  patientId VARCHAR(50) NOT NULL,
  patientName VARCHAR(255),
  patientEmail VARCHAR(255),
  patientPhone VARCHAR(20),
  doctorId VARCHAR(50) NOT NULL,
  doctorName VARCHAR(255),
  doctorSpecialization VARCHAR(255),
  slotId VARCHAR(50) NOT NULL,
  appointmentDate DATE NOT NULL,
  appointmentTime TIME NOT NULL,
  duration INT,
  purpose VARCHAR(255),
  status ENUM('PENDING','CONFIRMED','CANCELLED','COMPLETED','NO_SHOW','RESCHEDULE_REQUESTED') NOT NULL,
  insuranceProvider VARCHAR(255),
  patientIdNumber VARCHAR(50),
  notes TEXT,
  createdAt DATETIME,
  updatedAt DATETIME,
  doctorAvatar TEXT,
  rescheduleStatus ENUM('SUCCESSFUL','REJECTED','REQUESTED'),
  newAppointmentDate DATE,
  newAppointmentTime TIME,
  rescheduleStatusChangedAt DATETIME,
  FOREIGN KEY (patientId) REFERENCES patient(id),
  FOREIGN KEY (doctorId) REFERENCES doctor(id),
  FOREIGN KEY (slotId) REFERENCES doctor_slot(id)
);

-- User sessions table
CREATE TABLE IF NOT EXISTS user_session (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  jwt_token TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- =====================================================
-- CONTENT MANAGEMENT TABLES
-- =====================================================

-- Table for managing homepage content sections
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
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table for managing homepage banners
CREATE TABLE IF NOT EXISTS homepage_banners (
  id VARCHAR(50) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  subtitle VARCHAR(255),
  description TEXT,
  image_url TEXT NOT NULL,
  button_text VARCHAR(100),
  button_link VARCHAR(255),
  display_order INT DEFAULT 0,
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table for managing legacy/statistics items
CREATE TABLE IF NOT EXISTS legacy_items (
  id VARCHAR(50) PRIMARY KEY,
  icon_class VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table for managing specialties/departments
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
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table for managing contact information
CREATE TABLE IF NOT EXISTS contact_info (
  id VARCHAR(50) PRIMARY KEY,
  contact_type VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(255),
  value TEXT NOT NULL,
  icon_class VARCHAR(100),
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =====================================================
-- ALTER TABLE COMMANDS FOR EXISTING DATABASES
-- =====================================================

-- Update profile image columns to LONGBLOB for better storage
ALTER TABLE users MODIFY COLUMN profileImage LONGBLOB;
ALTER TABLE doctor MODIFY COLUMN profileImage LONGBLOB;
ALTER TABLE patient MODIFY COLUMN profileImage LONGBLOB;

-- Add missing columns to doctor table if they don't exist
ALTER TABLE doctor ADD COLUMN IF NOT EXISTS availableSlots INT DEFAULT 0;

-- Add missing columns to doctor_slot table if they don't exist
ALTER TABLE doctor_slot ADD COLUMN IF NOT EXISTS maxCapacity INT AFTER maxPatients;
ALTER TABLE doctor_slot ADD COLUMN IF NOT EXISTS bookedCount INT DEFAULT 0 AFTER maxCapacity;
ALTER TABLE doctor_slot ADD COLUMN IF NOT EXISTS isAvailable BOOLEAN DEFAULT TRUE AFTER bookedCount;
ALTER TABLE doctor_slot ADD COLUMN IF NOT EXISTS createdAt DATETIME AFTER isAvailable;
ALTER TABLE doctor_slot ADD COLUMN IF NOT EXISTS updatedAt DATETIME AFTER createdAt;

-- =====================================================
-- DEFAULT DATA INSERTION
-- =====================================================

-- Insert default admin user (password: admin123)
INSERT INTO users (id, name, email, password_hash, role, status) VALUES 
('admin-001', 'System Administrator', 'admin@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ADMIN', 'active')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert default doctor user (password: doctor123)
INSERT INTO users (id, name, email, password_hash, role, status) VALUES 
('doc-001', 'Dr. John Doe', 'doctor@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'DOCTOR', 'active')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert default patient user (password: patient123)
INSERT INTO users (id, name, email, password_hash, role, status) VALUES 
('pat-001', 'Patient User', 'patient@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'PATIENT', 'active')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert default content for About Us section
INSERT INTO homepage_content (id, section_name, title, content) VALUES 
('about-001', 'about', 'ABOUT US', 'StreamHawkX Hospital, located in the heart of Coimbatore, was established in the year 2000 by the Tamil Nadu Government Charitable Trust with the noble mission of providing specialized medical care for women and children. Over the years, this esteemed institution has evolved into a multispecialty healthcare center, offering a comprehensive range of medical services under one roof.\n\nFrom its humble beginnings as a dedicated facility for maternal and pediatric care, StreamHawkX Hospital has expanded its expertise across multiple medical disciplines, ensuring high-quality treatment and compassionate healthcare for patients of all ages. The hospital is equipped with state-of-the-art medical technology, modern infrastructure, and a team of highly qualified doctors, surgeons, and healthcare professionals committed to delivering excellence in patient care.')
ON DUPLICATE KEY UPDATE title = VALUES(title), content = VALUES(content);

-- Insert default content for Legacy section
INSERT INTO homepage_content (id, section_name, title) VALUES 
('legacy-001', 'legacy', 'A LEGACY OF TRUST, VALUE AND REPUTATION')
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- Insert default legacy items
INSERT INTO legacy_items (id, icon_class, title, description, display_order) VALUES 
('legacy-item-001', 'fas fa-history', '24+ Years of Service', 'Comprehensive healthcare and medical services provided to the Coimbatore community for over two decades', 1),
('legacy-item-002', 'fas fa-eye', '1+ Visionary', 'Focused on a mission to make healthcare accessible, affordable, and reliable to everyone', 2),
('legacy-item-003', 'fas fa-building', '32+ Departments', 'Comprehensive multidisciplinary healthcare with specialists across all major medical fields', 3)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description);

-- Insert default content for Specialties section
INSERT INTO homepage_content (id, section_name, title, content) VALUES 
('specialties-001', 'specialties', 'OUR SPECIALTIES', 'StreamHawkX Hospital offers a comprehensive range of medical specialties with cutting-edge technology and world-class healthcare professionals. Experience excellence in every aspect of your healthcare journey.')
ON DUPLICATE KEY UPDATE title = VALUES(title), content = VALUES(content);

-- Insert default specialties
INSERT INTO specialties (id, title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order) VALUES 
('specialty-001', 'Critical Medicine', 'Our intensive care unit provides 24/7 monitoring and treatment for critically ill patients with state-of-the-art equipment and specialized medical team.', 'fas fa-hands-helping', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-heartbeat', 1),
('specialty-002', 'Cardiology', 'Advanced cardiac care center offering comprehensive heart health services including diagnostics, treatment, and preventive care using cutting-edge technology.', 'fas fa-heartbeat', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-heart', 2),
('specialty-003', 'General Surgery', 'Comprehensive surgical services including minimally invasive procedures, advanced laparoscopic surgery, and specialized operations with experienced surgeons.', 'fas fa-procedures', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-surgical-tools', 3),
('specialty-004', 'Pediatrics', 'Specialized healthcare for infants, children, and adolescents with child-friendly environment and pediatric specialists dedicated to young patients.', 'fas fa-baby', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-child', 4),
('specialty-005', 'Gynecology', 'Comprehensive women\'s health services including obstetrics, gynecology, and maternal care with experienced female specialists and modern facilities.', 'fas fa-female', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-venus', 5),
('specialty-006', 'Ophthalmology', 'Advanced eye care services including cataract surgery, retinal treatments, and comprehensive vision care with state-of-the-art diagnostic equipment.', 'fas fa-eye', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-glasses', 6)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description);

-- Insert default content for Find Doctor section
INSERT INTO homepage_content (id, section_name, title, subtitle, description, button_text) VALUES 
('find-doctor-001', 'find-doctor', 'Avoid Hassles & Delays', 'Have StreamHawk Online Service better and quicker!', 'Don\'t worry! Find your doctor online! Book as you wish with ease. We offer you a free channel to service, make your appointment now.', 'Find Doctors')
ON DUPLICATE KEY UPDATE title = VALUES(title), subtitle = VALUES(subtitle), description = VALUES(description);

-- Insert default contact information
INSERT INTO contact_info (id, contact_type, title, value, icon_class, display_order) VALUES 
('contact-001', 'emergency_phone', 'Emergency Contact', '999-999-1234', 'fas fa-phone', 1),
('contact-002', 'hospital_address', 'Hospital Address', '123, Main Street, Coimbatore, India, PIN-641001', 'fas fa-map-marker-alt', 2)
ON DUPLICATE KEY UPDATE title = VALUES(title), value = VALUES(value);

-- Insert default banners
INSERT INTO homepage_banners (id, title, subtitle, description, image_url, button_text, button_link, display_order) VALUES 
('banner-001', 'Experience Unmatched Excellence at StreamHawkX Hospital', 'India\'s Premier Medical Destination', 'Discover world-class healthcare services and compassionate care in the heart of Coimbatore. Our dedicated team of specialists ensures every patient receives personalized attention and state-of-the-art treatment.', '/assets/banner-1.jpg', 'Learn More', '#', 1),
('banner-002', 'Round-the-Clock Emergency Medical Services', 'Immediate Assistance When Every Second Counts', 'Our responsive emergency care team is equipped to handle critical situations with speed and precision. Experience care that not only saves lives but also restores hope during urgent moments.', '/assets/banner-2.jpg', 'Emergency Info', '#', 2)
ON DUPLICATE KEY UPDATE title = VALUES(title), subtitle = VALUES(subtitle), description = VALUES(description);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Verify all tables exist
SHOW TABLES;

-- Check table structures
DESCRIBE users;
DESCRIBE doctor;
DESCRIBE patient;
DESCRIBE doctor_slot;
DESCRIBE appointment;
DESCRIBE user_session;
DESCRIBE homepage_content;
DESCRIBE homepage_banners;
DESCRIBE legacy_items;
DESCRIBE specialties;
DESCRIBE contact_info;

-- Verify default data
SELECT 'Users' as table_name, COUNT(*) as count FROM users
UNION ALL
SELECT 'Doctors' as table_name, COUNT(*) as count FROM doctor
UNION ALL
SELECT 'Patients' as table_name, COUNT(*) as count FROM patient
UNION ALL
SELECT 'Appointments' as table_name, COUNT(*) as count FROM appointment
UNION ALL
SELECT 'Doctor Slots' as table_name, COUNT(*) as count FROM doctor_slot
UNION ALL
SELECT 'Homepage Content' as table_name, COUNT(*) as count FROM homepage_content
UNION ALL
SELECT 'Legacy Items' as table_name, COUNT(*) as count FROM legacy_items
UNION ALL
SELECT 'Specialties' as table_name, COUNT(*) as count FROM specialties
UNION ALL
SELECT 'Contact Info' as table_name, COUNT(*) as count FROM contact_info
UNION ALL
SELECT 'Banners' as table_name, COUNT(*) as count FROM homepage_banners;

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================

SELECT 'Database setup completed successfully!' as status; 