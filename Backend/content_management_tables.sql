-- Content Management Database Tables
-- Add these tables to your existing doctor_appointment database

USE doctor_appointment;

-- Table for managing homepage content sections
CREATE TABLE homepage_content (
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
CREATE TABLE homepage_banners (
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
CREATE TABLE legacy_items (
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
CREATE TABLE specialties (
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
CREATE TABLE contact_info (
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

-- Insert default content for About Us section
INSERT INTO homepage_content (id, section_name, title, content) VALUES 
('about-001', 'about', 'ABOUT US', 'StreamHawkX Hospital, located in the heart of Coimbatore, was established in the year 2000 by the Tamil Nadu Government Charitable Trust with the noble mission of providing specialized medical care for women and children. Over the years, this esteemed institution has evolved into a multispecialty healthcare center, offering a comprehensive range of medical services under one roof.\n\nFrom its humble beginnings as a dedicated facility for maternal and pediatric care, StreamHawkX Hospital has expanded its expertise across multiple medical disciplines, ensuring high-quality treatment and compassionate healthcare for patients of all ages. The hospital is equipped with state-of-the-art medical technology, modern infrastructure, and a team of highly qualified doctors, surgeons, and healthcare professionals committed to delivering excellence in patient care.');

-- Insert default content for Legacy section
INSERT INTO homepage_content (id, section_name, title) VALUES 
('legacy-001', 'legacy', 'A LEGACY OF TRUST, VALUE AND REPUTATION');

-- Insert default legacy items
INSERT INTO legacy_items (id, icon_class, title, description, display_order) VALUES 
('legacy-item-001', 'fas fa-history', '24+ Years of Service', 'Comprehensive healthcare and medical services provided to the Coimbatore community for over two decades', 1),
('legacy-item-002', 'fas fa-eye', '1+ Visionary', 'Focused on a mission to make healthcare accessible, affordable, and reliable to everyone', 2),
('legacy-item-003', 'fas fa-building', '32+ Departments', 'Comprehensive multidisciplinary healthcare with specialists across all major medical fields', 3);

-- Insert default content for Specialties section
INSERT INTO homepage_content (id, section_name, title, content) VALUES 
('specialties-001', 'specialties', 'OUR SPECIALTIES', 'StreamHawkX Hospital offers a comprehensive range of medical specialties with cutting-edge technology and world-class healthcare professionals. Experience excellence in every aspect of your healthcare journey.');

-- Insert default specialties
INSERT INTO specialties (id, title, description, icon_class, gradient_from, gradient_to, hover_color, text_color, secondary_icon, display_order) VALUES 
('specialty-001', 'Critical Medicine', 'Our intensive care unit provides 24/7 monitoring and treatment for critically ill patients with state-of-the-art equipment and specialized medical team.', 'fas fa-hands-helping', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-heartbeat', 1),
('specialty-002', 'Cardiology', 'Advanced cardiac care center offering comprehensive heart health services including diagnostics, treatment, and preventive care using cutting-edge technology.', 'fas fa-heartbeat', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-heart', 2),
('specialty-003', 'General Surgery', 'Comprehensive surgical services including minimally invasive procedures, advanced laparoscopic surgery, and specialized operations with experienced surgeons.', 'fas fa-procedures', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-surgical-tools', 3),
('specialty-004', 'Pediatrics', 'Specialized healthcare for infants, children, and adolescents with child-friendly environment and pediatric specialists dedicated to young patients.', 'fas fa-baby', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-child', 4),
('specialty-005', 'Gynecology', 'Comprehensive women\'s health services including obstetrics, gynecology, and maternal care with experienced female specialists and modern facilities.', 'fas fa-female', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-venus', 5),
('specialty-006', 'Ophthalmology', 'Advanced eye care services including cataract surgery, retinal treatments, and comprehensive vision care with state-of-the-art diagnostic equipment.', 'fas fa-eye', 'from-teal-600', 'to-teal-700', 'hover:bg-teal-600', 'text-teal-600', 'fas fa-glasses', 6);

-- Insert default content for Find Doctor section
INSERT INTO homepage_content (id, section_name, title, subtitle, description, button_text) VALUES 
('find-doctor-001', 'find-doctor', 'Avoid Hassles & Delays', 'Have StreamHawk Online Service better and quicker!', 'Don\'t worry! Find your doctor online! Book as you wish with ease. We offer you a free channel to service, make your appointment now.', 'Find Doctors');

-- Insert default contact information
INSERT INTO contact_info (id, contact_type, title, value, icon_class, display_order) VALUES 
('contact-001', 'emergency_phone', 'Emergency Contact', '999-999-1234', 'fas fa-phone', 1),
('contact-002', 'hospital_address', 'Hospital Address', '123, Main Street, Coimbatore, India, PIN-641001', 'fas fa-map-marker-alt', 2);

-- Insert default banners
INSERT INTO homepage_banners (id, title, subtitle, description, image_url, button_text, button_link, display_order) VALUES 
('banner-001', 'Experience Unmatched Excellence at StreamHawkX Hospital', 'India\'s Premier Medical Destination', 'Discover world-class healthcare services and compassionate care in the heart of Coimbatore. Our dedicated team of specialists ensures every patient receives personalized attention and state-of-the-art treatment.', '/assets/banner-1.jpg', 'Learn More', '#', 1),
('banner-002', 'Round-the-Clock Emergency Medical Services', 'Immediate Assistance When Every Second Counts', 'Our responsive emergency care team is equipped to handle critical situations with speed and precision. Experience care that not only saves lives but also restores hope during urgent moments.', '/assets/banner-2.jpg', 'Emergency Info', '#', 2); 