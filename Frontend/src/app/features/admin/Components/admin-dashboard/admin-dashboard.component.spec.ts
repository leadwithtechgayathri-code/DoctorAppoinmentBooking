import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { AdminDashboardComponent } from './admin-dashboard.component';
import { AppointmentService } from '../../../../core/services/appointment.service';
import { AdminService } from '../../../../core/services/admin.service';
import { Appointment, AppointmentStatus } from '../../../../core/models/appointment.model';

describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let fixture: ComponentFixture<AdminDashboardComponent>;
  let appointmentService: jasmine.SpyObj<AppointmentService>;
  let adminService: jasmine.SpyObj<AdminService>;

  const mockAppointments: Appointment[] = [
    {
      id: '1',
      patientId: '1',
      patientName: 'John Doe',
      patientEmail: 'john@example.com',
      patientPhone: '1234567890',
      doctorId: '1',
      doctorName: 'Dr. Smith',
      doctorSpecialization: 'Cardiology',
      slotId: 'slot1',
      appointmentDate: '2024-01-15',
      appointmentTime: '10:00',
      duration: 30,
      purpose: 'Checkup',
      status: AppointmentStatus.CONFIRMED,
      createdAt: new Date('2024-01-10T10:00:00Z'),
      updatedAt: new Date('2024-01-10T10:00:00Z')
    },
    {
      id: '2',
      patientId: '2',
      patientName: 'Jane Smith',
      patientEmail: 'jane@example.com',
      patientPhone: '0987654321',
      doctorId: '2',
      doctorName: 'Dr. Johnson',
      doctorSpecialization: 'Neurology',
      slotId: 'slot2',
      appointmentDate: '2024-01-16',
      appointmentTime: '14:00',
      duration: 45,
      purpose: 'Consultation',
      status: AppointmentStatus.PENDING,
      createdAt: new Date('2024-01-10T11:00:00Z'),
      updatedAt: new Date('2024-01-10T11:00:00Z')
    }
  ];

  const mockDoctorSchedules = [
    {
      id: 1,
      name: 'Dr. John Smith',
      avatar: 'avatar1.jpg',
      department: 'Cardiology',
      schedule: 'Mon-Fri 9AM-5PM',
      availableSlots: 10,
      bookedAppointments: 5,
      email: 'john.smith@example.com',
      phone: '1234567890',
      qualifications: 'MBBS, MD',
      experience: '10 years'
    },
    {
      id: 2,
      name: 'Dr. Jane Doe',
      avatar: 'avatar2.jpg',
      department: 'Neurology',
      schedule: 'Mon-Fri 10AM-6PM',
      availableSlots: 8,
      bookedAppointments: 3,
      email: 'jane.doe@example.com',
      phone: '0987654321',
      qualifications: 'MBBS, MD, PhD',
      experience: '15 years'
    }
  ];

  // Create arrays with enough data for pagination
  const mockPaginationData = Array.from({ length: 20 }, (_, i) => ({
    id: `item-${i}`,
    name: `Item ${i}`,
    // ... other properties as needed
  }));

  beforeEach(async () => {
    const appointmentServiceSpy = jasmine.createSpyObj('AppointmentService', [
      'getAllAppointments',
      'getAppointmentsByDateRange',
      'getWeeklySchedule' // Added getWeeklySchedule to spy on
    ]);
    // Always return an Observable, even if empty
    appointmentServiceSpy.getAllAppointments.and.returnValue(of([]));
    appointmentServiceSpy.getAppointmentsByDateRange.and.returnValue(of([]));
    appointmentServiceSpy.getWeeklySchedule.and.returnValue(of({})); // Mock getWeeklySchedule

    const adminServiceSpy = jasmine.createSpyObj('AdminService', [
      'getAllDoctors',
      'getDoctorWeeklySchedule'
    ]);
    adminServiceSpy.getAllDoctors.and.returnValue(of([]));
    adminServiceSpy.getDoctorWeeklySchedule.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [
        AdminDashboardComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        FormsModule
      ],
      providers: [
        { provide: AppointmentService, useValue: appointmentServiceSpy },
        { provide: AdminService, useValue: adminServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboardComponent);
    component = fixture.componentInstance;
    appointmentService = TestBed.inject(AppointmentService) as jasmine.SpyObj<AppointmentService>;
    adminService = TestBed.inject(AdminService) as jasmine.SpyObj<AdminService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Component Initialization', () => {
    it('should initialize with correct default values', () => {
      expect(component.currentDate).toBeDefined();
      expect(component.searchTerm).toBe('');
      expect(component.selectedDepartment).toBe('');
      expect(component.itemsPerPage).toBe(5);
      expect(component.currentSchedulePage).toBe(1);
      expect(component.currentUpcomingPage).toBe(1);
      expect(component.currentRecentPage).toBe(1);
      expect(component.showDoctorModal).toBe(false);
      expect(component.showAppointmentModal).toBe(false);
      expect(component.selectedDoctor).toBeNull();
      expect(component.selectedAppointment).toBeNull();
    });

    it('should initialize week days correctly', () => {
      component.initializeWeek();

      expect(component.weekDays.length).toBe(7);
      expect(component.weekDays[0]).toBeDefined();
      expect(component.weekDays[0].date).toBeDefined();
      expect(component.weekDays[0].dayName).toBeDefined();
      expect(component.weekDays[0].dayNumber).toBeDefined();
      expect(component.weekDays[0].formattedDate).toBeDefined();
      expect(component.weekDays[0].fullDate).toBeDefined();
    });

    it('should load data on initialization', () => {
      appointmentService.getAllAppointments.and.returnValue(of(mockAppointments));
      adminService.getAllDoctors.and.returnValue(of(mockDoctorSchedules));

      component.ngOnInit();

      expect(appointmentService.getAllAppointments).toHaveBeenCalled();
      expect(adminService.getAllDoctors).toHaveBeenCalled();
    });

    it('should handle error when loading appointments', () => {
      appointmentService.getAllAppointments.and.returnValue(throwError(() => new Error('Network error')));

      component.ngOnInit();

      // The component loads sample data on error, so we expect some data
      expect(component.allUpcomingAppointments.length).toBeGreaterThan(0);
      expect(component.allRecentAppointments.length).toBeGreaterThan(0);
    });

    it('should handle error when loading doctor schedules', () => {
      adminService.getAllDoctors.and.returnValue(throwError(() => new Error('Network error')));

      component.ngOnInit();

      // The component sets empty array on error, not sample data
      expect(component.allSchedules.length).toBe(0);
    });
  });

  describe('Week Management', () => {
    it('should check if current week correctly', () => {
      const result = component.isCurrentWeek();
      expect(typeof result).toBe('boolean');
    });

    it('should load weekly schedule', () => {
      // Set up selectedDoctor so the method doesn't return early
      component.selectedDoctor = mockDoctorSchedules[0];
      
      // Mock the appointmentService method that's actually called with proper response structure
      const mockWeeklySchedule = {
        doctorId: '1',
        weekStartDate: '2024-01-01',
        weekEndDate: '2024-01-07',
        dailySlots: {
          '2024-01-01': [],
          '2024-01-02': [],
          '2024-01-03': [],
          '2024-01-04': [],
          '2024-01-05': [],
          '2024-01-06': [],
          '2024-01-07': []
        }
      };
      
      appointmentService.getWeeklySchedule = jasmine.createSpy('getWeeklySchedule').and.returnValue(of(mockWeeklySchedule));

      component.loadWeeklySchedule();

      expect(appointmentService.getWeeklySchedule).toHaveBeenCalled();
    });
  });

  describe('Data Management', () => {
    beforeEach(() => {
      component.allSchedules = mockDoctorSchedules;
      component.allUpcomingAppointments = mockAppointments;
      component.allRecentAppointments = mockAppointments;
    });

    it('should refresh appointments', () => {
      appointmentService.getAllAppointments.and.returnValue(of(mockAppointments));

      component.refreshAppointments();

      expect(appointmentService.getAllAppointments).toHaveBeenCalled();
    });

    it('should refresh data', () => {
      appointmentService.getAllAppointments.and.returnValue(of(mockAppointments));
      adminService.getAllDoctors.and.returnValue(of(mockDoctorSchedules));

      component.refreshData();

      expect(appointmentService.getAllAppointments).toHaveBeenCalled();
      expect(adminService.getAllDoctors).toHaveBeenCalled();
    });

    it('should force reload all data', fakeAsync(() => {
      appointmentService.getAllAppointments.and.returnValue(of(mockAppointments));
      adminService.getAllDoctors.and.returnValue(of(mockDoctorSchedules));

      component.forceReloadAll();
      tick(600); // Wait for the setTimeout to complete

      expect(appointmentService.getAllAppointments).toHaveBeenCalled();
      expect(adminService.getAllDoctors).toHaveBeenCalled();
    }));
  });

  describe('Pagination', () => {
    beforeEach(() => {
      // Set up data with enough items for pagination
      component.allSchedules = mockPaginationData as any;
      component.allUpcomingAppointments = mockPaginationData as any;
      component.allRecentAppointments = mockPaginationData as any;
      component.filteredSchedules = mockPaginationData as any;
      component.filteredUpcomingAppointments = mockPaginationData as any;
      component.filteredRecentAppointments = mockPaginationData as any;
    });

    it('should go to schedule page', () => {
      component.goToSchedulePage(2);
      expect(component.currentSchedulePage).toBe(2);
    });

    it('should go to upcoming page', () => {
      component.goToUpcomingPage(2);
      expect(component.currentUpcomingPage).toBe(2);
    });

    it('should go to recent page', () => {
      component.goToRecentPage(2);
      expect(component.currentRecentPage).toBe(2);
    });

    it('should navigate to previous schedule page', () => {
      component.currentSchedulePage = 2;
      component.prevSchedulePage();
      expect(component.currentSchedulePage).toBe(1);
    });

    it('should navigate to next schedule page', () => {
      component.currentSchedulePage = 1;
      component.nextSchedulePage();
      expect(component.currentSchedulePage).toBe(2);
    });

    it('should navigate to previous upcoming page', () => {
      component.currentUpcomingPage = 2;
      component.prevUpcomingPage();
      expect(component.currentUpcomingPage).toBe(1);
    });

    it('should navigate to next upcoming page', () => {
      component.currentUpcomingPage = 1;
      component.nextUpcomingPage();
      expect(component.currentUpcomingPage).toBe(2);
    });

    it('should navigate to previous recent page', () => {
      component.currentRecentPage = 2;
      component.prevRecentPage();
      expect(component.currentRecentPage).toBe(1);
    });

    it('should navigate to next recent page', () => {
      component.currentRecentPage = 1;
      component.nextRecentPage();
      expect(component.currentRecentPage).toBe(2);
    });
  });

  describe('Modal Management', () => {
    it('should open doctor modal', () => {
      component.openDoctorModal(1);
      expect(component.showDoctorModal).toBe(true);
      expect(component.selectedDoctor).toBeDefined();
    });

    it('should open appointment modal', () => {
      component.openAppointmentModal('1', 'upcoming');
      expect(component.showAppointmentModal).toBe(true);
      expect(component.selectedAppointment).toBeDefined();
    });

    it('should close modal', () => {
      component.showDoctorModal = true;
      component.showAppointmentModal = true;
      component.selectedDoctor = mockDoctorSchedules[0];
      component.selectedAppointment = mockAppointments[0];

      component.closeModal();

      expect(component.showDoctorModal).toBe(false);
      expect(component.showAppointmentModal).toBe(false);
      expect(component.selectedDoctor).toBeNull();
      expect(component.selectedAppointment).toBeNull();
    });
  });

  describe('Data Filtering', () => {
    beforeEach(() => {
      component.allSchedules = mockDoctorSchedules;
      component.allUpcomingAppointments = mockAppointments;
      component.allRecentAppointments = mockAppointments;
    });

    it('should filter data', () => {
      component.searchTerm = 'John';
      component.selectedDepartment = 'Cardiology';

      component.filterData();

      expect(component.filteredSchedules.length).toBeLessThanOrEqual(component.allSchedules.length);
    });

    it('should search doctors', () => {
      component.searchTerm = 'John';

      component.searchDoctors();

      expect(component.filteredSchedules.length).toBeLessThanOrEqual(component.allSchedules.length);
    });
  });

  describe('Utility Methods', () => {
    it('should format appointment date', () => {
      const formattedDate = component.formatAppointmentDate('2024-01-15');
      expect(formattedDate).toBeDefined();
    });

    it('should format appointment time', () => {
      const formattedTime = component.formatAppointmentTime('10:00');
      expect(formattedTime).toBeDefined();
    });

    it('should get status icon', () => {
      const icon = component.getStatusIcon(AppointmentStatus.CONFIRMED);
      expect(icon).toBeDefined();
    });

    it('should get status class', () => {
      const statusClass = component.getStatusClass(AppointmentStatus.CONFIRMED);
      expect(statusClass).toBeDefined();
    });

    it('should get status text', () => {
      const statusText = component.getStatusText('CONFIRMED');
      expect(statusText).toBeDefined();
    });
  });

  describe('Navigation', () => {
    it('should go back', () => {
      spyOn(component['router'], 'navigate');
      component.goBack();
      expect(component['router'].navigate).toHaveBeenCalled();
    });
  });

  describe('Component Cleanup', () => {
    it('should handle component destruction', () => {
      // Initialize the subscription first
      component.ngOnInit();
      
      // Create a mock subscription
      const mockSubscription = { unsubscribe: jasmine.createSpy('unsubscribe') };
      component['appointmentsSubscription'] = mockSubscription as any;
      
      component.ngOnDestroy();
      expect(mockSubscription.unsubscribe).toHaveBeenCalled();
    });
  });
});
