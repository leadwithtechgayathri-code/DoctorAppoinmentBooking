const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authenticateToken } = require('../middleware/auth');
const { requireSlotOwnerFromBody, requireSlotOwnerFromParam } = require('../middleware/slotAccess');
const {
  getDoctorProfile,
  getDoctorDashboard,
  getDoctorAppointments,
  updateAppointmentStatus,
  updateDoctorProfile,
  getDoctorSlots,
  getDoctorWeeklySchedule,
  createDoctorSlot,
  updateDoctorSlot,
  deleteDoctorSlot,
  getAvailableSlots,
  createBulkSlots,
  getDoctorProfileByDoctorId,
  makeSlotUnavailable,
  getDoctorsBySpecialization,
  getAvailableSlotsForReassignment
} = require('../controllers/doctorController');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/doctor-profiles/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'doctor-' + req.params.userId + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Apply authentication middleware to all doctor routes
router.use(authenticateToken);

// Doctor profile routes
router.get('/profile/:userId', getDoctorProfile);
router.put('/profile/:userId', upload.single('profileImage'), updateDoctorProfile);
router.get('/profile-image/:userId', (req, res) => {
  const { userId } = req.params;
  const db = require('../config/database');
  
  db.query('SELECT avatar FROM doctor WHERE user_id = ?', [userId], (err, results) => {
    if (err || results.length === 0) {
      return res.status(404).json({ message: 'Profile image not found' });
    }
    
    const avatarPath = results[0].avatar;
    if (!avatarPath) {
      return res.status(404).json({ message: 'No profile image uploaded' });
    }
    
    const fs = require('fs');
    const fullPath = path.join(__dirname, '..', '..', avatarPath);
    
    if (fs.existsSync(fullPath)) {
      res.sendFile(fullPath);
    } else {
      res.status(404).json({ message: 'Profile image file not found' });
    }
  });
});

// Test endpoint to check available doctor data
// Debug endpoints: admin only
const adminOnly = (req, res, next) => (req.user && req.user.role === 'ADMIN') ? next() : res.status(403).json({ message: 'Admin access required' });
router.get('/test-data', adminOnly, (req, res) => {
  const db = require('../config/database');
  
  // Get all doctors
  db.query('SELECT * FROM doctor LIMIT 5', (err, doctorResults) => {
    if (err) {
      console.error('❌ Error fetching doctor data:', err);
      return res.status(500).json({ message: 'Error fetching doctor data' });
    }
    
    // Get all users with DOCTOR role
    db.query('SELECT * FROM users WHERE role = "DOCTOR" LIMIT 5', (err2, userResults) => {
      if (err2) {
        console.error('❌ Error fetching user data:', err2);
        return res.status(500).json({ message: 'Error fetching user data' });
      }
      
      res.json({
        doctors: doctorResults,
        users: userResults,
        message: 'Test data retrieved successfully'
      });
    });
  });
});

// Debug endpoint to check avatar data
router.get('/debug-avatar/:userId', adminOnly, (req, res) => {
  const { userId } = req.params;
  const db = require('../config/database');
  
  const query = `
    SELECT 
      d.id,
      d.full_name,
      d.avatar,
      CASE 
        WHEN d.avatar IS NULL THEN 'NULL'
        WHEN d.avatar = '' THEN 'EMPTY'
        WHEN d.avatar LIKE 'data:image/%' THEN 'BASE64'
        ELSE 'FILE_PATH'
      END as avatar_type,
      LENGTH(d.avatar) as avatar_length,
      u.id as user_id,
      u.email,
      u.name,
      u.role
    FROM doctor d
    LEFT JOIN users u ON d.user_id = u.id
    WHERE d.user_id = ? OR u.id = ? OR u.email = ?
  `;
  
  db.query(query, [userId, userId, userId], (err, results) => {
    if (err) {
      console.error('❌ Error fetching avatar debug data:', err);
      return res.status(500).json({ message: 'Error fetching avatar debug data' });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    
    const doctor = results[0];
    const debugInfo = {
      doctor: {
        id: doctor.id,
        full_name: doctor.full_name,
        user_id: doctor.user_id,
        email: doctor.email,
        name: doctor.name,
        role: doctor.role
      },
      avatar: {
        data: doctor.avatar ? (doctor.avatar.startsWith('data:image/') ? 'BASE64_DATA_PRESENT' : doctor.avatar) : null,
        type: doctor.avatar_type,
        length: doctor.avatar_length
      },
      message: 'Avatar debug data retrieved successfully'
    };
    
    res.json(debugInfo);
  });
});

router.get('/doctor/:doctorId', getDoctorProfileByDoctorId);

// Doctor dashboard routes
router.get('/dashboard/:userId', getDoctorDashboard);

// Doctor appointment routes
router.get('/appointments/:userId', getDoctorAppointments);
router.put('/appointments/:appointmentId/status', updateAppointmentStatus);

// Doctor patient data routes - Search route must come before individual patient route
router.get('/patients/search', (req, res) => {
  const { q } = req.query;
  
  console.log('👨‍⚕️ DOCTOR: Searching patients with query:', q);
  
  // Check if user is doctor
  if (req.user.role !== 'DOCTOR') {
    console.log('❌ Access denied: User is not doctor');
    return res.status(403).json({ message: 'Doctor access required' });
  }

  if (!q || q.trim() === '') {
    return res.status(400).json({ message: 'Search query is required' });
  }

  const db = require('../config/database');
  const searchTerm = `%${q}%`;
  const query = `
    SELECT 
      u.id,
      u.email,
      u.name,
      u.role,
      u.createdAt,
      p.full_name,
      p.contact_number,
      p.dateOfBirth,
      p.gender,
      p.bloodType,
      p.address,
      p.city,
      p.state,
      p.zipCode,
      p.country,
      p.emergencyContact,
      p.emergencyPhone,
      p.emergencyRelation,
      p.allergies,
      p.currentMedications,
      p.medicalHistory,
      p.chronicConditions,
      p.previousSurgeries,
      p.familyMedicalHistory,
      p.primaryCarePhysician,
      p.preferredLanguage,
      p.occupation,
      p.smokingStatus,
      p.alcoholConsumption,
      p.exerciseFrequency,
      p.profileCompleted,
      p.profileCompletionPercentage,
      p.createdAt,
      p.updatedAt
    FROM users u
    LEFT JOIN patient p ON u.id = p.user_id
    WHERE u.role = 'PATIENT' 
    AND (u.name LIKE ? OR u.email LIKE ? OR p.full_name LIKE ? OR p.contact_number LIKE ?)
    -- a doctor only sees patients who have booked with them
    AND u.id IN (SELECT a.patientId FROM appointment a JOIN doctor d ON d.id = a.doctorId WHERE d.user_id = ?)
    ORDER BY u.name ASC
  `;

  db.query(query, [searchTerm, searchTerm, searchTerm, searchTerm, req.user.userId], (err, results) => {
    if (err) {
      console.error('❌ Database error searching patients:', err);
      return res.status(500).json({ message: 'Error searching patients' });
    }

    console.log('✅ Search results:', results.length);
    res.json(results);
  });
});

// Get patients who have appointments with the current doctor
router.get('/patients/my-patients', (req, res) => {
  console.log('👨‍⚕️ DOCTOR: Fetching my patients');
  
  // Check if user is doctor
  if (req.user.role !== 'DOCTOR') {
    console.log('❌ Access denied: User is not doctor');
    return res.status(403).json({ message: 'Doctor access required' });
  }

  const doctorId = req.user.userId;
  const db = require('../config/database');
  
  // First, let's get the doctor's ID from the doctor table
  const doctorQuery = `
    SELECT id FROM doctor WHERE user_id = ?
  `;
  
  db.query(doctorQuery, [doctorId], (err, doctorResults) => {
    if (err) {
      console.error('❌ Database error fetching doctor ID:', err);
      return res.status(500).json({ message: 'Error fetching doctor information' });
    }

    if (doctorResults.length === 0) {
      console.log('❌ Doctor not found in doctor table');
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    const doctorTableId = doctorResults[0].id;
    console.log('👨‍⚕️ Doctor ID from doctor table:', doctorTableId);

    // Now get patients who have appointments with this doctor
    const patientQuery = `
      SELECT DISTINCT
        u.id,
        u.email,
        u.name,
        u.role,
        u.createdAt,
        p.full_name,
        p.contact_number,
        p.dateOfBirth,
        p.gender,
        p.bloodType,
        p.address,
        p.city,
        p.state,
        p.zipCode,
        p.country,
        p.emergencyContact,
        p.emergencyPhone,
        p.emergencyRelation,
        p.allergies,
        p.currentMedications,
        p.medicalHistory,
        p.chronicConditions,
        p.previousSurgeries,
        p.familyMedicalHistory,
        p.primaryCarePhysician,
        p.preferredLanguage,
        p.occupation,
        p.smokingStatus,
        p.alcoholConsumption,
        p.exerciseFrequency,
        p.profileCompleted,
        p.profileCompletionPercentage,
        p.createdAt,
        p.updatedAt
      FROM users u
      LEFT JOIN patient p ON u.id = p.user_id
      INNER JOIN appointment a ON p.id = a.patientId
      WHERE u.role = 'PATIENT' AND a.doctorId = ?
      ORDER BY u.name ASC
    `;

    db.query(patientQuery, [doctorTableId], (err, results) => {
      if (err) {
        console.error('❌ Database error fetching my patients:', err);
        return res.status(500).json({ message: 'Error fetching my patients' });
      }

      console.log('✅ Successfully fetched my patients:', results.length);
      console.log('🔍 Query used doctor ID:', doctorTableId);
      res.json(results);
    });
  });
});

// Get individual patient by ID
router.get('/patients/:patientId', (req, res) => {
  const { patientId } = req.params;
  
  console.log('👨‍⚕️ DOCTOR: Fetching patient data:', patientId);
  
  // Check if user is doctor
  if (req.user.role !== 'DOCTOR') {
    console.log('❌ Access denied: User is not doctor');
    return res.status(403).json({ message: 'Doctor access required' });
  }

  const db = require('../config/database');
  const query = `
    SELECT 
      u.id,
      u.email,
      u.name,
      u.role,
      u.createdAt,
      p.full_name,
      p.contact_number,
      p.dateOfBirth,
      p.gender,
      p.bloodType,
      p.address,
      p.city,
      p.state,
      p.zipCode,
      p.country,
      p.emergencyContact,
      p.emergencyPhone,
      p.emergencyRelation,
      p.allergies,
      p.currentMedications,
      p.medicalHistory,
      p.chronicConditions,
      p.previousSurgeries,
      p.familyMedicalHistory,
      p.primaryCarePhysician,
      p.preferredLanguage,
      p.occupation,
      p.smokingStatus,
      p.alcoholConsumption,
      p.exerciseFrequency,
      p.profileCompleted,
      p.profileCompletionPercentage,
      p.createdAt,
      p.updatedAt
    FROM users u
    LEFT JOIN patient p ON u.id = p.user_id
    WHERE u.id = ? AND u.role = 'PATIENT'
      AND u.id IN (SELECT a.patientId FROM appointment a JOIN doctor d ON d.id = a.doctorId WHERE d.user_id = ?)
  `;

  db.query(query, [patientId, req.user.userId], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching patient data:', err);
      return res.status(500).json({ message: 'Error fetching patient data' });
    }

    if (results.length === 0) {
      console.log('❌ Patient not found:', patientId);
      return res.status(404).json({ message: 'Patient not found' });
    }

    console.log('✅ Successfully fetched patient data:', patientId);
    res.json(results[0]);
  });
});

// Get all patients for doctor search
router.get('/patients', (req, res) => {
  console.log('👨‍⚕️ DOCTOR: Fetching all patients for search');
  
  // Check if user is doctor
  if (req.user.role !== 'DOCTOR') {
    console.log('❌ Access denied: User is not doctor');
    return res.status(403).json({ message: 'Doctor access required' });
  }

  const db = require('../config/database');
  const query = `
    SELECT 
      u.id,
      u.email,
      u.name,
      u.role,
      u.createdAt,
      p.full_name,
      p.contact_number,
      p.dateOfBirth,
      p.gender,
      p.bloodType,
      p.address,
      p.city,
      p.state,
      p.zipCode,
      p.country,
      p.emergencyContact,
      p.emergencyPhone,
      p.emergencyRelation,
      p.allergies,
      p.currentMedications,
      p.medicalHistory,
      p.chronicConditions,
      p.previousSurgeries,
      p.familyMedicalHistory,
      p.primaryCarePhysician,
      p.preferredLanguage,
      p.occupation,
      p.smokingStatus,
      p.alcoholConsumption,
      p.exerciseFrequency,
      p.profileCompleted,
      p.profileCompletionPercentage,
      p.createdAt,
      p.updatedAt
    FROM users u
    LEFT JOIN patient p ON u.id = p.user_id
    WHERE u.role = 'PATIENT'
      AND u.id IN (SELECT a.patientId FROM appointment a JOIN doctor d ON d.id = a.doctorId WHERE d.user_id = ?)
    ORDER BY u.name ASC
  `;

  db.query(query, [req.user.userId], (err, results) => {
    if (err) {
      console.error('❌ Database error fetching all patients:', err);
      return res.status(500).json({ message: 'Error fetching patients' });
    }

    console.log('✅ Successfully fetched all patients:', results.length);
    res.json(results);
  });
});

// Doctor schedule routes - More specific routes first
router.get('/slots/:doctorId/reassignment/:date', getAvailableSlotsForReassignment);
router.get('/slots/:doctorId/available/:date', getAvailableSlots);
router.get('/schedule/:doctorId/weekly', getDoctorWeeklySchedule);
router.post('/slots', requireSlotOwnerFromBody, createDoctorSlot);
router.put('/slots/:slotId', requireSlotOwnerFromParam, updateDoctorSlot);
router.delete('/slots/:slotId', requireSlotOwnerFromParam, deleteDoctorSlot);
router.post('/slots/bulk', requireSlotOwnerFromBody, createBulkSlots);
router.get('/slots/:doctorId', getDoctorSlots);

// New routes for slot management and doctor search
router.put('/slots/:slotId/unavailable', requireSlotOwnerFromParam, makeSlotUnavailable);
router.get('/specialization/:specialization', getDoctorsBySpecialization);

// Add this route to fetch all doctors

// GET / - Return all doctors (for /api/doctors)
router.get('/', (req, res) => {
  const db = require('../config/database');
  db.query('SELECT * FROM doctor', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching doctors' });
    res.json(results);
  });
});

// Retain /all for backward compatibility if needed
router.get('/all', (req, res) => {
  const db = require('../config/database');
  db.query('SELECT * FROM doctor', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching doctors' });
    res.json(results);
  });
});



module.exports = router; 