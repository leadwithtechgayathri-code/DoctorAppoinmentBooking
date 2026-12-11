const request = require('supertest');
const express = require('express');

// Mock the database module (query + the transaction helpers the controller uses)
jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  beginTransaction: jest.fn(),
  commit: jest.fn(),
  rollback: jest.fn()
}));

// Mock the helpers module
jest.mock('../src/utils/helpers', () => ({
  handleForeignKeyError: jest.fn((table, condition, error, callback) => callback(error))
}));

const db = require('../src/config/database');

// Import the admin controller functions
const adminController = require('../src/controllers/adminController');

/**
 * Make db.query answer with the given results, in order, one per call.
 * Works for both call styles the code uses: query(sql, cb) and query(sql, params, cb).
 * Each result is [err, rows].
 */
const replyWith = (...results) => {
  let i = 0;
  db.query.mockImplementation((sql, params, cb) => {
    const callback = typeof params === 'function' ? params : cb;
    const [err, rows] = results[Math.min(i++, results.length - 1)];
    callback(err, rows);
  });
};

// Transactions succeed by default
const transactionsSucceed = () => {
  db.beginTransaction.mockImplementation((cb) => cb(null));
  db.commit.mockImplementation((cb) => cb(null));
  db.rollback.mockImplementation((cb) => cb());
};

// Create a mock Express app for testing
const app = express();
app.use(express.json());

const asAdmin = (req, res, next) => {
  req.user = { userId: 'admin-001', email: 'admin@example.com', role: 'ADMIN' };
  next();
};
const asPatient = (req, res, next) => {
  req.user = { userId: 'pat-001', email: 'patient@example.com', role: 'PATIENT' };
  next();
};

app.get('/api/admin/patients', asAdmin, adminController.getAllPatients);
app.get('/api/admin/patients/:patientId', asAdmin, adminController.getPatientById);
app.delete('/api/admin/patients/:patientId', asAdmin, adminController.deletePatient);
app.put('/api/admin/patients/:patientId/status', asAdmin, adminController.updatePatientStatus);
app.get('/api/admin/doctors', asAdmin, adminController.getAllDoctors);

// Same handlers reached by a non-admin
app.get('/as-patient/patients', asPatient, adminController.getAllPatients);
app.delete('/as-patient/patients/:patientId', asPatient, adminController.deletePatient);
app.get('/as-patient/doctors', asPatient, adminController.getAllDoctors);

describe('Admin Controller Tests', () => {
  beforeEach(() => {
    // mockReset also clears queued implementations, so tests can't leak into each other
    jest.resetAllMocks();
    transactionsSucceed();
  });

  describe('getAllPatients', () => {
    it('should return all patients when admin is authenticated', async () => {
      const mockPatients = [
        { id: 'pat-001', email: 'patient1@example.com', name: 'John Doe', role: 'PATIENT', full_name: 'John Doe', contact_number: '1234567890' },
        { id: 'pat-002', email: 'patient2@example.com', name: 'Jane Smith', role: 'PATIENT', full_name: 'Jane Smith', contact_number: '0987654321' }
      ];
      replyWith([null, mockPatients]);

      const response = await request(app).get('/api/admin/patients').expect(200);

      expect(response.body).toEqual(mockPatients);
      expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('should return 403 when user is not admin', async () => {
      const response = await request(app).get('/as-patient/patients').expect(403);

      expect(response.body).toEqual({ message: 'Admin access required' });
      expect(db.query).not.toHaveBeenCalled();
    });

    it('should return 500 when database error occurs', async () => {
      replyWith([new Error('Database connection failed'), null]);

      const response = await request(app).get('/api/admin/patients').expect(500);

      expect(response.body).toEqual({ message: 'Error fetching patients' });
    });
  });

  describe('getPatientById', () => {
    it('should return patient by ID when admin is authenticated', async () => {
      const mockPatient = { id: 'pat-001', email: 'patient1@example.com', name: 'John Doe', role: 'PATIENT', lastVisit: '2026-12-10' };
      replyWith([null, [mockPatient]]);

      const response = await request(app).get('/api/admin/patients/pat-001').expect(200);

      expect(response.body).toEqual(mockPatient);
      expect(db.query).toHaveBeenCalledTimes(1);
      expect(db.query.mock.calls[0][1]).toEqual(['pat-001']);
    });

    it('should return 404 when patient not found', async () => {
      replyWith([null, []]);

      const response = await request(app).get('/api/admin/patients/999').expect(404);

      expect(response.body).toEqual({ message: 'Patient not found' });
    });
  });

  describe('deletePatient', () => {
    it('should delete patient successfully when admin is authenticated', async () => {
      replyWith([null, { affectedRows: 1 }]);

      const response = await request(app).delete('/api/admin/patients/pat-001').expect(200);

      expect(response.body).toEqual({ message: 'Patient deleted successfully' });
      expect(db.beginTransaction).toHaveBeenCalledTimes(1);
      expect(db.commit).toHaveBeenCalledTimes(1);
      expect(db.rollback).not.toHaveBeenCalled();
    });

    it('should return 404 and roll back when patient not found for deletion', async () => {
      replyWith([null, { affectedRows: 0 }]);

      const response = await request(app).delete('/api/admin/patients/999').expect(404);

      expect(response.body).toEqual({ message: 'Patient not found' });
      expect(db.rollback).toHaveBeenCalledTimes(1);
      expect(db.commit).not.toHaveBeenCalled();
    });

    it('should return 403 and touch nothing when user is not admin', async () => {
      await request(app).delete('/as-patient/patients/pat-001').expect(403);

      expect(db.beginTransaction).not.toHaveBeenCalled();
      expect(db.query).not.toHaveBeenCalled();
    });
  });

  describe('updatePatientStatus', () => {
    it('should update patient status successfully', async () => {
      replyWith([null, { affectedRows: 1 }]);

      const response = await request(app)
        .put('/api/admin/patients/pat-001/status')
        .send({ status: 'inactive' })
        .expect(200);

      expect(response.body).toEqual({ message: 'Patient status updated successfully' });
      expect(db.query).toHaveBeenCalledTimes(1);
      expect(db.query.mock.calls[0][1]).toEqual(['inactive', 'pat-001']);
    });

    it('should return 404 when patient not found for status update', async () => {
      replyWith([null, { affectedRows: 0 }]);

      const response = await request(app)
        .put('/api/admin/patients/999/status')
        .send({ status: 'inactive' })
        .expect(404);

      expect(response.body).toEqual({ message: 'Patient not found' });
    });

    it('should return 400 when status is missing', async () => {
      const response = await request(app)
        .put('/api/admin/patients/pat-001/status')
        .send({})
        .expect(400);

      expect(response.body).toEqual({ message: 'Status is required' });
      expect(db.query).not.toHaveBeenCalled();
    });
  });

  describe('getAllDoctors', () => {
    it('should return all doctors when admin is authenticated', async () => {
      const mockDoctors = [
        { id: 'doc-001', email: 'doctor1@example.com', name: 'John Smith', role: 'DOCTOR', department: 'Cardiology' },
        { id: 'doc-002', email: 'doctor2@example.com', name: 'Jane Doe', role: 'DOCTOR', department: 'Neurology' }
      ];
      replyWith([null, mockDoctors]);

      const response = await request(app).get('/api/admin/doctors').expect(200);

      expect(response.body).toEqual(mockDoctors);
      expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('should return 403 when user is not admin', async () => {
      const response = await request(app).get('/as-patient/doctors').expect(403);

      expect(response.body).toEqual({ message: 'Admin access required' });
    });

    it('should return 500 when database error occurs while fetching doctors', async () => {
      replyWith([new Error('Database connection failed'), null]);

      const response = await request(app).get('/api/admin/doctors').expect(500);

      expect(response.body).toEqual({ message: 'Error fetching doctors' });
    });
  });
});
