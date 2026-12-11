const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getPatientProfile,
  updatePatientProfile,
  getUserProfile,
  getAllUsers,
  getAllSessions,
  deleteSession,
  validatePhone,
  validateEmail,
  bookAppointment,
  cancelAppointment,
  requestAppointmentReschedule,
  getPatientRescheduleRequests,
  uploadPatientProfileImage,
  getPatientProfileImage,
  changeAppointmentDate
} = require('../controllers/patientController');
const multer = require('multer');
const upload = multer();

// ✅ Update validation routes to match frontend API calls
router.post('/api/validate/phone', validatePhone); // Changed from '/validate/phone'
router.post('/api/validate/email', validateEmail); // Changed from '/validate/email'

// Fetch all appointments for a patient.
// Patients may only read their own; doctors only the ones booked with them; admins any.
router.get('/appointments/:patientId', authenticateToken, (req, res) => {
  const db = require('../config/database');
  const { patientId } = req.params;
  const { role, userId } = req.user;

  let query = 'SELECT * FROM appointment WHERE patientId = ?';
  const params = [patientId];

  if (role === 'PATIENT') {
    if (patientId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
  } else if (role === 'DOCTOR') {
    query += ' AND doctorId IN (SELECT id FROM doctor WHERE user_id = ?)';
    params.push(userId);
  } else if (role !== 'ADMIN') {
    return res.status(403).json({ message: 'Access denied' });
  }

  query += ' ORDER BY appointmentDate DESC, appointmentTime DESC';
  db.query(query, params, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching appointments' });
    res.json(results);
  });
});

// Book an appointment (for logged-in patients)
router.post('/appointments/book', authenticateToken, bookAppointment);
// Cancel an appointment (for logged-in patients)
router.post('/appointments/:appointmentId/cancel', authenticateToken, cancelAppointment);

// NEW: Request appointment reschedule (for logged-in patients)
router.post('/appointments/:appointmentId/reschedule', authenticateToken, requestAppointmentReschedule);

// NEW: Change appointment date directly (for logged-in patients)
router.put('/appointments/:appointmentId/change-date', authenticateToken, changeAppointmentDate);

// NEW: Get patient's reschedule requests
router.get('/reschedule-requests/:patientId', authenticateToken, getPatientRescheduleRequests);

// NEW: Update appointment status for patient (to support PUT /api/patient/appointments/:id/status)
router.put('/appointments/:appointmentId/status', authenticateToken, (req, res) => {
  const { status } = req.body;
  if (status === 'CANCELLED') {
    // Reuse cancelAppointment logic
    req.params.appointmentId = req.params.appointmentId;
    return cancelAppointment(req, res);
  } else {
    return res.status(400).json({ message: 'Only status update to CANCELLED is supported for patients.' });
  }
});

// Profile image upload and fetch
router.post('/profile-image/:patientId', authenticateToken, upload.single('profileImage'), uploadPatientProfileImage);
router.get('/profile-image/:patientId', getPatientProfileImage);

// Rest of the routes remain the same
router.use(authenticateToken);
// Fixed paths must come before '/:patientId', or Express matches them as a patient id.
router.get('/profile', getUserProfile);
router.get('/users', getAllUsers);
router.get('/sessions', getAllSessions);
router.delete('/sessions/:sessionId', deleteSession);
router.get('/:patientId', getPatientProfile);
router.put('/:userId', updatePatientProfile);

module.exports = router;