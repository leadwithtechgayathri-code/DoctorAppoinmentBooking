import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PatientProfileService, PatientProfile } from '../../../../core/services/patient-profile.service';

@Component({
  selector: 'app-patient-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [PatientProfileService],
  template: `
    <div class="min-h-screen bg-gray-50 p-6">
      <div class="max-w-4xl mx-auto">
        <!-- Header -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h1 class="text-2xl font-bold text-gray-900">Patient Search</h1>
          <p class="text-gray-600 mt-1">Search for patients by ID</p>
        </div>

        <!-- Search Form -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div class="flex gap-4">
            <input
              type="text"
              [(ngModel)]="searchId"
              placeholder="Enter Patient ID (e.g., PAT007)"
              class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            >
            <button
              (click)="searchPatient()"
              [disabled]="loading"
              class="bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
              {{ loading ? 'Searching...' : 'Search' }}
            </button>
          </div>
        </div>

        <!-- Error Message -->
        <div *ngIf="errorMessage" class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          <div class="flex items-center">
            <i class="fas fa-exclamation-circle mr-2"></i>
            {{ errorMessage }}
          </div>
        </div>

        <!-- Patient Details -->
        <div *ngIf="patient" class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 class="text-xl font-semibold text-gray-900 mb-4">Patient Details</h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Basic Information -->
            <div>
              <h3 class="text-lg font-medium text-gray-900 mb-3">Basic Information</h3>
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span class="text-gray-600">Patient ID:</span>
                  <span class="font-medium">{{ patient.id }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Name:</span>
                  <span class="font-medium">{{ patient.fullName }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Email:</span>
                  <span class="font-medium">{{ patient.email }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Phone:</span>
                  <span class="font-medium">{{ patient.phone }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Gender:</span>
                  <span class="font-medium">{{ patient.gender }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Date of Birth:</span>
                  <span class="font-medium">{{ patient.dateOfBirth }}</span>
                </div>
              </div>
            </div>

            <!-- Profile Status -->
            <div>
              <h3 class="text-lg font-medium text-gray-900 mb-3">Profile Status</h3>
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span class="text-gray-600">Completion:</span>
                  <span class="font-medium">{{ patient.profileCompletionPercentage }}%</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Status:</span>
                  <span class="font-medium" [class]="patient.profileCompleted ? 'text-green-600' : 'text-yellow-600'">
                    {{ patient.profileCompleted ? 'Complete' : 'Incomplete' }}
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Created:</span>
                  <span class="font-medium">{{ patient.createdAt | date:'short' }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Updated:</span>
                  <span class="font-medium">{{ patient.updatedAt | date:'short' }}</span>
                </div>
              </div>
            </div>

            <!-- Address Information -->
            <div class="md:col-span-2">
              <h3 class="text-lg font-medium text-gray-900 mb-3">Address</h3>
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span class="text-gray-600">Address:</span>
                  <span class="font-medium">{{ patient.address }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">City:</span>
                  <span class="font-medium">{{ patient.city }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">State:</span>
                  <span class="font-medium">{{ patient.state }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">ZIP Code:</span>
                  <span class="font-medium">{{ patient.zipCode }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Country:</span>
                  <span class="font-medium">{{ patient.country }}</span>
                </div>
              </div>
            </div>

            <!-- Emergency Contact -->
            <div class="md:col-span-2">
              <h3 class="text-lg font-medium text-gray-900 mb-3">Emergency Contact</h3>
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span class="text-gray-600">Name:</span>
                  <span class="font-medium">{{ patient.emergencyContactName }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Phone:</span>
                  <span class="font-medium">{{ patient.emergencyContactPhone }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Relationship:</span>
                  <span class="font-medium">{{ patient.emergencyContactRelation }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PatientSearchComponent {
  searchId: string = '';
  patient: PatientProfile | null = null;
  loading = false;
  errorMessage = '';

  constructor(private patientProfileService: PatientProfileService) {}

  searchPatient(): void {
    if (!this.searchId.trim()) {
      this.errorMessage = 'Please enter a Patient ID';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.patient = null;

    this.patientProfileService.getPatientById(this.searchId.trim()).subscribe({
      next: (patient) => {
        this.loading = false;
        if (patient) {
          this.patient = patient;
          console.log('Patient found:', patient);
        } else {
          this.errorMessage = 'Patient not found. Please check the ID and try again.';
        }
      },
      error: (error) => {
        this.loading = false;
        console.error('Error searching patient:', error);
        this.errorMessage = 'Error searching for patient. Please try again.';
      }
    });
  }
}
