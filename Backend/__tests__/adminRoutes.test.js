const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

// Mock the auth middleware
jest.mock('../src/middleware/auth', () => ({
  authenticateToken: jest.fn((req, res, next) => {
    req.user = {
      id: '1',
      email: 'admin@example.com',
      role: 'ADMIN'
    };
    next();
  }),
  requireRole: jest.fn((role) => (req, res, next) => {
    if (req.user.role === role) {
      next();
    } else {
      res.status(403).json({ message: 'Access denied' });
    }
  })
}));

// Mock the admin controller
const mockAdminController = {
  getAllPatients: jest.fn((req, res) => res.json({ patients: [] })),
  getPatientById: jest.fn((req, res) => res.json({ patient: {} })),
  deletePatient: jest.fn((req, res) => res.json({ success: true })),
  updatePatientStatus: jest.fn((req, res) => res.json({ success: true })),
  getAllDoctors: jest.fn((req, res) => res.json({ doctors: [] })),
  getDoctorById: jest.fn((req, res) => res.json({ doctor: {} })),
  createDoctor: jest.fn((req, res) => res.json({ success: true })),
  updateDoctor: jest.fn((req, res) => res.json({ success: true })),
  deleteDoctor: jest.fn((req, res) => res.json({ success: true })),
  getAllAppointments: jest.fn((req, res) => res.json({ appointments: [] })),
  updateAppointmentStatus: jest.fn((req, res) => res.json({ success: true })),
  getAdminProfile: jest.fn((req, res) => res.json({ profile: {} })),
  updateAdminProfile: jest.fn((req, res) => res.json({ success: true })),
  updateAdminPassword: jest.fn((req, res) => res.json({ success: true })),
  // Routes added after these tests were first written
  sendMessageToPatient: jest.fn((req, res) => res.json({ success: true })),
  changeAppointmentDoctor: jest.fn((req, res) => res.json({ success: true })),
  reassignAppointmentToSimilarDoctor: jest.fn((req, res) => res.json({ success: true })),
  getAllRescheduleRequests: jest.fn((req, res) => res.json([])),
  approveRescheduleRequest: jest.fn((req, res) => res.json({ success: true })),
  rejectRescheduleRequest: jest.fn((req, res) => res.json({ success: true })),
  truncateTables: jest.fn((req, res) => res.json({ success: true })),
  clearAllData: jest.fn((req, res) => res.json({ success: true })),
  getDoctorProfileImage: jest.fn((req, res) => res.json({})),
  updateAdminProfileImage: jest.fn((req, res) => res.json({ success: true }))
};

jest.mock('../src/controllers/adminController', () => mockAdminController);

// The admin router also serves login sessions (from the patient controller);
// mock it and the database so no real connection is opened during tests.
jest.mock('../src/controllers/patientController', () => ({
  getAllSessions: jest.fn((req, res) => res.json([])),
  deleteSession: jest.fn((req, res) => res.json({ success: true }))
}));
jest.mock('../src/config/database', () => ({ query: jest.fn() }));

const adminRoutes = require('../src/routes/adminRoutes');

describe('Admin Routes Tests', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/admin', adminRoutes);
    jest.clearAllMocks();
  });

  describe('Patient Management Routes', () => {
    it('should handle GET /api/admin/patients route', async () => {
      const response = await request(app)
        .get('/api/admin/patients')
        .expect(200);

      expect(mockAdminController.getAllPatients).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ patients: [] });
    });

    it('should handle GET /api/admin/patients/:patientId route', async () => {
      const response = await request(app)
        .get('/api/admin/patients/1')
        .expect(200);

      expect(mockAdminController.getPatientById).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ patient: {} });
    });

    it('should handle DELETE /api/admin/patients/:patientId route', async () => {
      const response = await request(app)
        .delete('/api/admin/patients/1')
        .expect(200);

      expect(mockAdminController.deletePatient).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });

    it('should handle PUT /api/admin/patients/:patientId/status route', async () => {
      const response = await request(app)
        .put('/api/admin/patients/1/status')
        .send({ status: 'ACTIVE' })
        .expect(200);

      expect(mockAdminController.updatePatientStatus).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });
  });

  describe('Doctor Management Routes', () => {
    it('should handle GET /api/admin/doctors route', async () => {
      const response = await request(app)
        .get('/api/admin/doctors')
        .expect(200);

      expect(mockAdminController.getAllDoctors).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ doctors: [] });
    });

    it('should handle GET /api/admin/doctors/:doctorId route', async () => {
      const response = await request(app)
        .get('/api/admin/doctors/1')
        .expect(200);

      expect(mockAdminController.getDoctorById).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ doctor: {} });
    });

    it('should handle POST /api/admin/doctors route', async () => {
      const doctorData = {
        email: 'doctor@example.com',
        password: 'password123',
        name: 'Dr. John Smith',
        department: 'Cardiology'
      };

      const response = await request(app)
        .post('/api/admin/doctors')
        .send(doctorData)
        .expect(200);

      expect(mockAdminController.createDoctor).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });

    it('should handle PUT /api/admin/doctors/:doctorId route', async () => {
      const updateData = {
        name: 'Dr. John Smith Updated',
        department: 'Neurology'
      };

      const response = await request(app)
        .put('/api/admin/doctors/1')
        .send(updateData)
        .expect(200);

      expect(mockAdminController.updateDoctor).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });

    it('should handle DELETE /api/admin/doctors/:doctorId route', async () => {
      const response = await request(app)
        .delete('/api/admin/doctors/1')
        .expect(200);

      expect(mockAdminController.deleteDoctor).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });
  });

  describe('Appointment Management Routes', () => {
    it('should handle GET /api/admin/appointments route', async () => {
      const response = await request(app)
        .get('/api/admin/appointments')
        .expect(200);

      expect(mockAdminController.getAllAppointments).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ appointments: [] });
    });

    it('should handle PUT /api/admin/appointments/:appointmentId/status route', async () => {
      const response = await request(app)
        .put('/api/admin/appointments/1/status')
        .send({ status: 'CONFIRMED' })
        .expect(200);

      expect(mockAdminController.updateAppointmentStatus).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });
  });

  describe('Admin Profile Routes', () => {
    it('should handle GET /api/admin/profile route', async () => {
      const response = await request(app)
        .get('/api/admin/profile')
        .expect(200);

      expect(mockAdminController.getAdminProfile).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ profile: {} });
    });

    it('should handle PUT /api/admin/profile route', async () => {
      const profileData = {
        name: 'Admin Updated',
        email: 'admin@example.com'
      };

      const response = await request(app)
        .put('/api/admin/profile')
        .send(profileData)
        .expect(200);

      expect(mockAdminController.updateAdminProfile).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });

    it('should handle PUT /api/admin/profile/password route', async () => {
      const passwordData = {
        currentPassword: 'oldpassword',
        newPassword: 'newpassword'
      };

      const response = await request(app)
        .put('/api/admin/profile/password')
        .send(passwordData)
        .expect(200);

      expect(mockAdminController.updateAdminPassword).toHaveBeenCalledTimes(1);
      expect(response.body).toEqual({ success: true });
    });
  });

  describe('Route Parameters', () => {
    it('should pass patient ID parameter correctly', async () => {
      await request(app)
        .get('/api/admin/patients/123')
        .expect(200);

      const mockCall = mockAdminController.getPatientById.mock.calls[0];
      expect(mockCall[0].params.patientId).toBe('123');
    });

    it('should pass doctor ID parameter correctly', async () => {
      await request(app)
        .get('/api/admin/doctors/456')
        .expect(200);

      const mockCall = mockAdminController.getDoctorById.mock.calls[0];
      expect(mockCall[0].params.doctorId).toBe('456');
    });

    it('should pass appointment ID parameter correctly', async () => {
      await request(app)
        .put('/api/admin/appointments/789/status')
        .send({ status: 'CONFIRMED' })
        .expect(200);

      const mockCall = mockAdminController.updateAppointmentStatus.mock.calls[0];
      expect(mockCall[0].params.appointmentId).toBe('789');
    });
  });

  describe('Request Body Handling', () => {
    it('should handle JSON request body for patient status update', async () => {
      const statusData = { status: 'INACTIVE' };

      await request(app)
        .put('/api/admin/patients/1/status')
        .send(statusData)
        .expect(200);

      const mockCall = mockAdminController.updatePatientStatus.mock.calls[0];
      expect(mockCall[0].body).toEqual(statusData);
    });

    it('should handle JSON request body for doctor creation', async () => {
      const doctorData = {
        email: 'newdoctor@example.com',
        password: 'password123',
        name: 'Dr. New Doctor',
        department: 'Pediatrics'
      };

      await request(app)
        .post('/api/admin/doctors')
        .send(doctorData)
        .expect(200);

      const mockCall = mockAdminController.createDoctor.mock.calls[0];
      expect(mockCall[0].body).toEqual(doctorData);
    });
  });
}); 