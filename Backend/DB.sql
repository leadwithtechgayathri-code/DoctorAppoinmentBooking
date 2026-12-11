create database doctor_appointment;
use doctor_appointment;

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
  status VARCHAR(50) DEFAULT 'active',
  createdBy VARCHAR(50),
  profileImage BLOB,
  created_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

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

CREATE TABLE user_session (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL,
  jwt_token TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

ALTER TABLE doctor ADD COLUMN availableSlots INT DEFAULT 0;

DESCRIBE doctor_slot;

-- Add missing columns if needed
ALTER TABLE doctor_slot ADD COLUMN maxCapacity INT AFTER maxPatients;
ALTER TABLE doctor_slot ADD COLUMN bookedCount INT DEFAULT 0 AFTER maxCapacity;
ALTER TABLE doctor_slot ADD COLUMN isAvailable BOOLEAN DEFAULT TRUE AFTER bookedCount;
ALTER TABLE doctor_slot ADD COLUMN createdAt DATETIME AFTER isAvailable;
ALTER TABLE doctor_slot ADD COLUMN updatedAt DATETIME AFTER createdAt;
select * from users;
select * from appointment;
select * from patient;
select * from doctor;
select * from doctor_slot;	

SELECT * FROM doctor_slot WHERE doctor_id = ? AND date = ? AND isAvailable = 1;