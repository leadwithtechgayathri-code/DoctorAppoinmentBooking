const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const upload = multer();
const {
  getAllPatients,
  getPatientById,
  deletePatient,
  updatePatientStatus,
  sendMessageToPatient,
  getAllDoctors,
  getDoctorProfileImage,
  createDoctor,
  getDoctorById,
  updateDoctor,
  deleteDoctor,
  truncateTables,
  clearAllData,
  getAllAppointments,
  updateAppointmentStatus,
  getAllRescheduleRequests,
  approveRescheduleRequest,
  rejectRescheduleRequest,
  changeAppointmentDoctor,
  reassignAppointmentToSimilarDoctor,
  getAdminProfile,
  updateAdminProfile,
  updateAdminPassword,
  updateAdminProfileImage
} = require('../controllers/adminController');

// Apply authentication middleware to all admin routes
router.use(authenticateToken);

// Patient management routes
router.get('/patients', getAllPatients);
router.get('/patients/:patientId', getPatientById);
router.delete('/patients/:patientId', deletePatient);
router.put('/patients/:patientId/status', updatePatientStatus);
router.post('/patients/:patientId/message', sendMessageToPatient);

// Doctor management routes
router.get('/doctors', getAllDoctors);
router.get('/doctors/:doctorId/profile-image', getDoctorProfileImage);
router.post('/doctors', createDoctor);
router.get('/doctors/:doctorId', getDoctorById);
router.put('/doctors/:doctorId', updateDoctor);
router.delete('/doctors/:doctorId', deleteDoctor);

// Appointment management routes
router.get('/appointments', getAllAppointments);
router.put('/appointments/:appointmentId/status', updateAppointmentStatus);

// New appointment doctor management routes
router.put('/appointments/:appointmentId/change-doctor', changeAppointmentDoctor);
router.put('/appointments/:appointmentId/reassign', reassignAppointmentToSimilarDoctor);

// Reschedule request management routes
router.get('/reschedule-requests', getAllRescheduleRequests);
router.put('/reschedule-requests/:appointmentId/approve', approveRescheduleRequest);
router.put('/reschedule-requests/:appointmentId/reject', rejectRescheduleRequest);

// System management routes
router.post('/truncate-tables', truncateTables);
router.post('/clear-all-data', clearAllData);

// Password reset by an admin (there is no email-based reset).
// Sets a random temporary password, which the admin passes on to the user;
// the user must choose a new password at their next login.
router.post('/users/:userId/reset-password', (req, res) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  const { userId } = req.params;
  if (userId === req.user.userId) {
    return res.status(400).json({ message: 'Use your profile page to change your own password' });
  }
  const db = require('../config/database');
  const bcrypt = require('bcryptjs');
  const crypto = require('crypto');

  // 10 characters, no look-alike characters (0/O, 1/l/I)
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const temporaryPassword = Array.from(crypto.randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');

  db.query('SELECT id, name, email, role FROM users WHERE id = ?', [userId], async (err, rows) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });
    const target = rows[0];
    try {
      const hash = await bcrypt.hash(temporaryPassword, 10);
      db.query('UPDATE users SET password_hash = ?, mustChangePassword = TRUE WHERE id = ?', [hash, userId], (err2) => {
        if (err2) return res.status(500).json({ message: 'Error resetting password' });
        // Sign the user out everywhere
        db.query('DELETE FROM user_session WHERE user_id = ?', [userId], () => {
          console.log(`🔑 ADMIN: Password reset for ${target.role} ${target.id}`);
          res.json({
            message: 'Password reset. Give the temporary password to the user; they must change it at next login.',
            user: { id: target.id, name: target.name, email: target.email, role: target.role },
            temporaryPassword
          });
        });
      });
    } catch (e) {
      res.status(500).json({ message: 'Error resetting password' });
    }
  });
});

// Login session management (controllers check for the ADMIN role)
const { getAllSessions, deleteSession } = require('../controllers/patientController');
router.get('/sessions', getAllSessions);
router.delete('/sessions/:sessionId', deleteSession);

// Admin profile management routes
router.get('/profile', getAdminProfile);
router.put('/profile', updateAdminProfile);
router.put('/profile/password', updateAdminPassword);
router.post('/profile/image', upload.single('profileImage'), updateAdminProfileImage);

module.exports = router; 