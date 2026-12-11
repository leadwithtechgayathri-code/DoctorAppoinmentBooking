import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { ReportManagementComponent } from './report-management.component';

// Mock child components
@Component({
  selector: 'app-doctor-report',
  template: '<div>Mock Doctor Report</div>',
  standalone: true
})
class MockDoctorReportComponent {}

@Component({
  selector: 'app-patient-report',
  template: '<div>Mock Patient Report</div>',
  standalone: true
})
class MockPatientReportComponent {}

describe('ReportManagementComponent', () => {
  let component: ReportManagementComponent;
  let fixture: ComponentFixture<ReportManagementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        ReportManagementComponent,
        CommonModule,
        HttpClientTestingModule,
        MockDoctorReportComponent,
        MockPatientReportComponent
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReportManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Component Initialization', () => {
    it('should initialize with default values', () => {
      expect(component.activeTab).toBe('doctor');
      expect(component.currentDate).toBeDefined();
      expect(component.currentDate instanceof Date).toBe(true);
    });

    it('should have current date set to today', () => {
      const today = new Date();
      const componentDate = component.currentDate;
      
      expect(componentDate.getDate()).toBe(today.getDate());
      expect(componentDate.getMonth()).toBe(today.getMonth());
      expect(componentDate.getFullYear()).toBe(today.getFullYear());
    });
  });

  describe('Tab Management', () => {
    it('should switch to doctor tab', () => {
      component.setActiveTab('doctor');
      expect(component.activeTab).toBe('doctor');
    });

    it('should switch to patient tab', () => {
      component.setActiveTab('patient');
      expect(component.activeTab).toBe('patient');
    });

    it('should toggle between tabs correctly', () => {
      // Start with doctor tab
      expect(component.activeTab).toBe('doctor');
      
      // Switch to patient tab
      component.setActiveTab('patient');
      expect(component.activeTab).toBe('patient');
      
      // Switch back to doctor tab
      component.setActiveTab('doctor');
      expect(component.activeTab).toBe('doctor');
    });
  });

  describe('Component Behavior', () => {
    it('should maintain tab state after multiple switches', () => {
      component.setActiveTab('patient');
      component.setActiveTab('doctor');
      component.setActiveTab('patient');
      
      expect(component.activeTab).toBe('patient');
    });

    it('should handle invalid tab values gracefully', () => {
      // @ts-ignore - Testing invalid input
      component.setActiveTab('invalid');
      expect(component.activeTab).toBe('invalid');
    });
  });
});
