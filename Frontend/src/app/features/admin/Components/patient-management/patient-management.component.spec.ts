import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';

import { PatientManagementComponent } from './patient-management.component';
import { AdminService } from '../../../../core/services/admin.service';

describe('PatientManagementComponent', () => {
  let component: PatientManagementComponent;
  let fixture: ComponentFixture<PatientManagementComponent>;
  let adminService: jasmine.SpyObj<AdminService>;

  const mockPatients = [
    {
      id: '1',
      name: 'John Doe',
      email: 'john@example.com',
      phone: '1234567890',
      status: 'active' as const,
      age: 30,
      gender: 'Male',
      diagnosis: 'Hypertension',
      lastVisit: '2024-01-15',
      profileCompleted: true,
      profileCompletionPercentage: 85,
      dateOfBirth: '1990-01-01'
    }
  ];

  beforeEach(async () => {
    const adminServiceSpy = jasmine.createSpyObj('AdminService', [
      'getAllPatients',
      'deletePatient'
    ]);
    adminServiceSpy.getAllPatients.and.returnValue(of(mockPatients));
    adminServiceSpy.deletePatient.and.returnValue(of({ success: true }));

    await TestBed.configureTestingModule({
      imports: [
        PatientManagementComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        FormsModule
      ],
      providers: [
        { provide: AdminService, useValue: adminServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PatientManagementComponent);
    component = fixture.componentInstance;
    adminService = TestBed.inject(AdminService) as jasmine.SpyObj<AdminService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.currentPage).toBe(1);
    expect(component.patientsPerPage).toBe(10);
    expect(component.searchTerm).toBe('');
    expect(component.selectedStatus).toBe('all');
  });

  it('should calculate age correctly', () => {
    const patient = {
      ...mockPatients[0],
      dateOfBirth: '1990-01-01'
    };
    const age = component.calculateAge(patient);
    expect(age).toBeGreaterThan(0);
  });
});
