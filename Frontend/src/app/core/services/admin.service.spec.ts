import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { AdminService } from './admin.service';
import { AuthService } from './auth.service';
import { UserRole } from '../models/user.model';

describe('AdminService', () => {
  let service: AdminService;
  let httpMock: HttpTestingController;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', [
      'hasRole',
      'getAuthToken'
    ]);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AdminService,
        { provide: AuthService, useValue: authServiceSpy }
      ]
    });

    service = TestBed.inject(AdminService);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('createDoctorAccount', () => {
    it('should create doctor account successfully when admin is authorized', () => {
      const doctorData = {
        email: 'doctor@example.com',
        password: 'password123',
        name: 'Dr. John Smith'
      };

      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.createDoctorAccount(doctorData.email, doctorData.password, doctorData.name).subscribe(response => {
        expect(response.success).toBe(true);
        expect(response.message).toBe('Doctor account created successfully');
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/doctors');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        ...doctorData,
        role: 'DOCTOR'
      });
      expect(req.request.headers.get('Authorization')).toBe('Bearer mock-token');

      req.flush({ success: true, message: 'Doctor account created successfully' });
    });

    it('should return error when admin is not authorized', () => {
      authService.hasRole.and.returnValue(of(false));

      service.createDoctorAccount('doctor@example.com', 'password123', 'Dr. John Smith').subscribe({
        error: (error) => {
          expect(error.message).toBe('Unauthorized access');
        }
      });
    });

    it('should handle HTTP error when creating doctor account', () => {
      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.createDoctorAccount('doctor@example.com', 'password123', 'Dr. John Smith').subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to create doctor account');
        }
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/doctors');
      req.error(new ErrorEvent('Network error'));
    });
  });

  describe('getAllPatients', () => {
    it('should return all patients when admin is authorized', () => {
      const mockPatients = [
        { id: '1', name: 'John Doe', email: 'john@example.com' },
        { id: '2', name: 'Jane Smith', email: 'jane@example.com' }
      ];

      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.getAllPatients().subscribe(patients => {
        expect(patients).toEqual(mockPatients);
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/patients');
      expect(req.request.method).toBe('GET');
      expect(req.request.headers.get('Authorization')).toBe('Bearer mock-token');

      req.flush(mockPatients);
    });

    it('should return error when admin is not authorized', () => {
      authService.hasRole.and.returnValue(of(false));

      service.getAllPatients().subscribe({
        error: (error) => {
          expect(error.message).toBe('Unauthorized access');
        }
      });
    });
  });

  describe('deletePatient', () => {
    it('should delete patient successfully when admin is authorized', () => {
      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.deletePatient('1').subscribe(response => {
        expect(response.success).toBe(true);
        expect(response.message).toBe('Patient deleted successfully');
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/patients/1');
      expect(req.request.method).toBe('DELETE');
      expect(req.request.headers.get('Authorization')).toBe('Bearer mock-token');

      req.flush({ success: true, message: 'Patient deleted successfully' });
    });

    it('should handle HTTP error when deleting patient', () => {
      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.deletePatient('1').subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to delete patient');
        }
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/patients/1');
      req.error(new ErrorEvent('Network error'));
    });
  });

  describe('getUserStatistics', () => {
    it('should return user statistics when admin is authorized', () => {
      const mockStats = {
        total: 100,
        admins: 5,
        doctors: 20,
        patients: 75,
        active: 90
      };

      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.getUserStatistics().subscribe(stats => {
        expect(stats).toEqual(mockStats);
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/statistics');
      expect(req.request.method).toBe('GET');
      expect(req.request.headers.get('Authorization')).toBe('Bearer mock-token');

      req.flush(mockStats);
    });

    it('should return error when admin is not authorized', () => {
      authService.hasRole.and.returnValue(of(false));

      service.getUserStatistics().subscribe({
        error: (error) => {
          expect(error.message).toBe('Unauthorized access');
        }
      });
    });
  });

  describe('clearAllData', () => {
    it('should clear all data successfully when admin is authorized', () => {
      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.clearAllData().subscribe(response => {
        expect(response.success).toBe(true);
        expect(response.message).toBe('All data cleared successfully');
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/clear-data');
      expect(req.request.method).toBe('DELETE');
      expect(req.request.headers.get('Authorization')).toBe('Bearer mock-token');

      req.flush({ success: true, message: 'All data cleared successfully' });
    });

    it('should handle HTTP error when clearing data', () => {
      authService.hasRole.and.returnValue(of(true));
      authService.getAuthToken.and.returnValue('mock-token');

      service.clearAllData().subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to clear data');
        }
      });

      const req = httpMock.expectOne('http://localhost:3000/api/admin/clear-data');
      req.error(new ErrorEvent('Network error'));
    });
  });
});
