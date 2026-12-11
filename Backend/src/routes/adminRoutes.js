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