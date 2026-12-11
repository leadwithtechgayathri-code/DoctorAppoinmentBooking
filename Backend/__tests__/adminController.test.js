const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

// Mock the database module
jest.mock('../src/config/database', () => ({
  query: jest.fn()
}));

// Mock the helpers module
jest.mock('../src/utils/helpers', () => ({
  handleForeignKeyError: jest.fn()
}));

const db = require('../src/config/database');
const { handleForeignKeyError } = require('../src/utils/helpers');

// Import the admin controller functions
const adminController = require('../src/controllers/adminController');

// Create a mock Express app for testing
const app = express();
app.use(express.json());

// Mock middleware for authentication
const mockAuthMiddleware = (req, res, next) => {
  req.user = {
    id: '1',
    email: 'admin@example.com',
    role: 'ADMIN'
  };
  next();
};

// Mock middleware for patient authentication
const mockPatientAuthMiddleware = (req, res, next) => {
  req.user = {
    id: '2',
    email: 'patient@example.com',
    role: 'PATIENT'
  };
  next();
};

// Add routes for testing
app.get('/api/admin/patients', mockAuthMiddleware, adminController.getAllPatients);
app.get('/api/admin/patients/:patientId', mockAuthMiddleware, adminController.getPatientById);
app.delete('/api/admin/patients/:patientId', mockAuthMiddleware, adminController.deletePatient);
app.put('/api/admin/patients/:patientId/status', mockAuthMiddleware, adminController.updatePatientStatus);
app.get('/api/admin/doctors', mockAuthMiddleware, adminController.getAllDoctors);

describe('Admin Controller Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllPatients', () => {
    it('should return all patients when admin is authenticated', async () => {
      // Mock database response
      const mockPatients = [
        {
          id: '1',
          email: 'patient1@example.com',
          name: 'John Doe',
          role: 'PATIENT',
          full_name: 'John Doe',
          contact_number: '1234567890',
          createdAt: '2024-01-01'
        },
        {
          id: '2',
          email: 'patient2@example.com',
          name: 'Jane Smith',
          role: 'PATIENT',
          full_name: 'Jane Smith',
          contact_number: '0987654321',
          createdAt: '2024-01-02'
        }
      ];

      db.query.mockImplementation((query, callback) => {
        callback(null, mockPatients);
      });

      const response = await request(app)
        .get('/api/admin/patients')
        .expect(200);

      expect(response.body).toEqual(mockPatients);
      expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('should return 403 when user is not admin', async () => {
      // Create a route with patient auth middleware
      app.get('/api/admin/patients-unauthorized', mockPatientAuthMiddleware, adminController.getAllPatients);

      const response = await request(app)
        .get('/api/admin/patients-unauthorized')
        .expect(403);

      expect(response.body).toEqual({ message: 'Admin access required' });
    });

    it('should return 500 when database error occurs', async () => {
      db.query.mockImplementation((query, callback) => {
        callback(new Error('Database connection failed'), null);
      });

      const response = await request(app)
        .get('/api/admin/patients')
        .expect(500);

      expect(response.body).toEqual({ message: 'Error fetching patients' });
    });
  });

  describe('getPatientById', () => {
    it('should return patient by ID when admin is authenticated', async () => {
      const mockPatient = {
        id: '1',
        email: 'patient1@example.com',
        name: 'John Doe',
        role: 'PATIENT',
        full_name: 'John Doe',
        contact_number: '1234567890',
        createdAt: '2024-01-01'
      };

      db.query.mockImplementation((query, callback) => {
        callback(null, [mockPatient]);
      });

      const response = await request(app)
        .get('/api/admin/patients/1')
        .expect(200);

      expect(response.body).toEqual(mockPatient);
      expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('should return 404 when patient not found', async () => {
      db.query.mockImplementation((query, callback) => {
        callback(null, []);
      });

      const response = await request(app)
        .get('/api/admin/patients/999')
        .expect(404);

      expect(response.body).toEqual({ message: 'Patient not found' });
    });
  });

  describe('deletePatient', () => {
    it('should delete patient successfully when admin is authenticated', async () => {
      // Mock successful database operations
      db.query
        .mockImplementationOnce((query, callback) => {
          // First call - find patient
          callback(null, [{ id: '1', user_id: '1' }]);
        })
        .mockImplementationOnce((query, callback) => {
          // Second call - delete appointments
          callback(null, { affectedRows: 2 });
        })
        .mockImplementationOnce((query, callback) => {
          // Third call - delete patient record
          callback(null, { affectedRows: 1 });
        })
        .mockImplementationOnce((query, callback) => {
          // Fourth call - delete user account
          callback(null, { affectedRows: 1 });
        });

      const response = await request(app)
        .delete('/api/admin/patients/1')
        .expect(200);

      expect(response.body).toEqual({ 
        success: true, 
        message: 'Patient deleted successfully' 
      });
      expect(db.query).toHaveBeenCalledTimes(4);
    });

    it('should return 404 when patient not found for deletion', async () => {
      db.query.mockImplementation((query, callback) => {
        callback(null, []);
      });

      const response = await request(app)
        .delete('/api/admin/patients/999')
        .expect(404);

      expect(response.body).toEqual({ message: 'Patient not found' });
    });
  });

  describe('updatePatientStatus', () => {
    it('should update patient status successfully', async () => {
      const mockPatient = { id: '1', user_id: '1' };
      
      db.query
        .mockImplementationOnce((query, callback) => {
          // First call - find patient
          callback(null, [mockPatient]);
        })
        .mockImplementationOnce((query, callback) => {
          // Second call - update status
          callback(null, { affectedRows: 1 });
        });

      const response = await request(app)
        .put('/api/admin/patients/1/status')
        .send({ status: 'ACTIVE' })
        .expect(200);

      expect(response.body).toEqual({ 
        success: true, 
        message: 'Patient status updated successfully' 
      });
      expect(db.query).toHaveBeenCalledTimes(2);
    });

    it('should return 404 when patient not found for status update', async () => {
      db.query.mockImplementation((query, callback) => {
        callback(null, []);
      });

      const response = await request(app)
        .put('/api/admin/patients/999/status')
        .send({ status: 'ACTIVE' })
        .expect(404);

      expect(response.body).toEqual({ message: 'Patient not found' });
    });
  });

  describe('getAllDoctors', () => {
    it('should return all doctors when admin is authenticated', async () => {
      const mockDoctors = [
        {
          id: '1',
          email: 'doctor1@example.com',
          name: 'Dr. John Smith',
          role: 'DOCTOR',
          full_name: 'Dr. John Smith',
          contact_number: '1234567890',
          department: 'Cardiology',
          qualifications: 'MBBS, MD',
          experience: '10 years',
          createdAt: '2024-01-01'
        },
        {
          id: '2',
          email: 'doctor2@example.com',
          name: 'Dr. Jane Doe',
          role: 'DOCTOR',
          full_name: 'Dr. Jane Doe',
          contact_number: '0987654321',
          department: 'Neurology',
          qualifications: 'MBBS, MD, PhD',
          experience: '15 years',
          createdAt: '2024-01-02'
        }
      ];

      db.query.mockImplementation((query, callback) => {
        callback(null, mockDoctors);
      });

      const response = await request(app)
        .get('/api/admin/doctors')
        .expect(200);

      expect(response.body).toEqual(mockDoctors);
      expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('should return 500 when database error occurs while fetching doctors', async () => {
      db.query.mockImplementation((query, callback) => {
        callback(new Error('Database connection failed'), null);
      });

      const response = await request(app)
        .get('/api/admin/doctors')
        .expect(500);

      expect(response.body).toEqual({ message: 'Error fetching doctors' });
    });
  });
}); 