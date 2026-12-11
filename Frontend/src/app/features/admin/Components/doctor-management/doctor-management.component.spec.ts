import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { DoctorManagementComponent } from './doctor-management.component';
import { AdminService } from '../../../../core/services/admin.service';

describe('DoctorManagementComponent', () => {
  let component: DoctorManagementComponent;
  let fixture: ComponentFixture<DoctorManagementComponent>;
  let adminService: jasmine.SpyObj<AdminService>;

  const mockDoctors = [
    {
      id: '1',
      name: 'Dr. John Smith',
      email: 'john.smith@example.com',
      phone: '+1-555-0123',
      department: 'Cardiology',
      specialization: 'Cardiologist',
      experience: 10,
      qualifications: 'MBBS, MD',
      status: 'active' as const,
      contact_number: '+1-555-0123',
      gender: 'Male',
      joiningMonth: 1,
      joiningYear: 2020,
      languages: 'English, Spanish',
      licence_key: 'LIC001',
      schedule: 'Mon-Fri 9AM-5PM'
    }
  ];

  beforeEach(async () => {
    const adminServiceSpy = jasmine.createSpyObj('AdminService', [
      'getAllDoctors',
      'getDoctorProfileImage'
    ]);

    await TestBed.configureTestingModule({
      imports: [
        DoctorManagementComponent,
        HttpClientTestingModule,
        FormsModule,
        RouterTestingModule
      ],
      providers: [
        { provide: AdminService, useValue: adminServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DoctorManagementComponent);
    component = fixture.componentInstance;
    adminService = TestBed.inject(AdminService) as jasmine.SpyObj<AdminService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.doctors).toEqual([]);
    expect(component.filteredDoctors).toEqual([]);
    expect(component.currentPage).toBe(1);
    expect(component.itemsPerPage).toBe(10);
  });

  it('should get status class correctly', () => {
    expect(component.getStatusClass('active')).toBe('bg-green-100 text-green-800');
    expect(component.getStatusClass('inactive')).toBe('bg-red-100 text-red-800');
  });
});
