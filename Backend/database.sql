-- Database schema for Doctor Appointment System

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS doctor_appointment;
USE doctor_appointment;

-- Users table
CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'DOCTOR', 'PATIENT') NOT NULL,
  status VARCHAR(50) DEFAULT 'active',
  mustChangePassword BOOLEAN DEFAULT FALSE,
  department VARCHAR(255),
  phone VARCHAR(20),
  profileImage BLOB,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Doctor table
CREATE TABLE doctor (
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
  profileImage BLOB,
  created_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Patient table
CREATE TABLE patient (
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
  profileImage BLOB,
  createdAt DATETIME,
  updatedAt DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Doctor slot table
CREATE TABLE doctor_slot (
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
CREATE TABLE appointment (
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
CREATE TABLE user_session (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  jwt_token TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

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