import { CommonModule } from '@angular/common';
import { PatientDocumentsComponent } from '../../../shared/patient-documents/patient-documents.component';
import { VitalsPanelComponent } from '../../../shared/clinical/vitals-panel.component';
import { LabResultsPanelComponent } from '../../../shared/clinical/lab-results-panel.component';
import { PrescriptionListComponent } from '../../../shared/clinical/prescription-list.component';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { DoctorService } from '../../../core/services/doctor.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';

interface Patient {
  id: string;
  name: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  bloodType?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  emergencyRelation?: string;
  allergies?: string;
  currentMedications?: string;
  medicalHistory?: string;
  chronicConditions?: string;
  previousSurgeries?: string;
  familyMedicalHistory?: string;
  primaryCarePhysician?: string;
  preferredLanguage?: string;
  occupation?: string;
  smokingStatus?: string;
  alcoholConsumption?: string;
  exerciseFrequency?: string;
  profileCompleted?: boolean;
  profileCompletionPercentage?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

@Component({
  selector: 'app-doctor-patient-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PatientDocumentsComponent, VitalsPanelComponent, LabResultsPanelComponent, PrescriptionListComponent],
  templateUrl: './doctor-patient-search.component.html',
  styleUrls: ['./doctor-patient-search.component.css']
})
export class DoctorPatientSearchComponent implements OnInit {
  patientData: Patient[] = [];
  filteredPatients: Patient[] = [];
  currentPage = 1;
  patientsPerPage = 10;
  searchTerm = '';
  selectedFilter = 'all'; // 'all', 'my-patients', 'search'
  isLoading = false;
  errorMessage = '';

  // Filtering fields for table columns
  filters = {
    patientId: '',
    name: '',
    age: '',
    contact: '',
    diagnosis: ''
  };

  // Modal states
  selectedPatient: Patient | null = null;
  showPatientModal = false;
  showMessageModal = false;
  message = {
    recipient: '',
    subject: '',
    content: ''
  };

  constructor(
    private router: Router,
    private doctorService: DoctorService
  ) {}

  ngOnInit(): void {
    this.loadPatients();
    this.updateCurrentDate();
  }

  loadPatients(): void {
    this.isLoading = true;
    this.errorMessage = '';

    let patientObservable;
    if (this.selectedFilter === 'my-patients') {
      patientObservable = this.doctorService.getMyPatients();
    } else {
      patientObservable = this.doctorService.getAllPatients();
    }

    patientObservable
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (patients) => {
          console.log('Patients loaded:', patients);
          this.patientData = patients.map((p: any) => this.normalizePatient(p));
          this.applyFilters();
        },
        error: (error) => {
          console.error('Error loading patients:', error);
          this.errorMessage = 'Failed to load patients. Please check your connection and try again.';
        }
      });
  }

  applyFilters(): void {
    this.filteredPatients = this.patientData.filter(patient => {
      const matchesId = !this.filters.patientId || patient.id.toLowerCase().includes(this.filters.patientId.toLowerCase());
      const matchesName = !this.filters.name || patient.name.toLowerCase().includes(this.filters.name.toLowerCase());
      const matchesContact = !this.filters.contact || (patient.phone && patient.phone.includes(this.filters.contact));
      const matchesDiagnosis = !this.filters.diagnosis || (patient.medicalHistory && patient.medicalHistory.toLowerCase().includes(this.filters.diagnosis.toLowerCase()));
      
      return matchesId && matchesName && matchesContact && matchesDiagnosis;
    });
    
    this.currentPage = 1;
  }

  normalizePatient(p: any): Patient {
    const get = (...keys: string[]) => {
      for (const key of keys) {
        if (p[key] !== undefined && p[key] !== null) {
          return p[key];
        }
      }
      return '';
    };

    const getStatus = () => {
      if (p.profileCompleted) return 'active';
      if (p.profileCompletionPercentage && p.profileCompletionPercentage > 50) return 'pending';
      return 'inactive';
    };

    return {
      id: get('id'),
      name: get('name', 'full_name'),
      email: get('email'),
      phone: get('phone', 'contact_number'),
      dateOfBirth: get('dateOfBirth'),
      gender: get('gender'),
      address: get('address'),
      city: get('city'),
      state: get('state'),
      zipCode: get('zipCode'),
      country: get('country'),
      bloodType: get('bloodType'),
      emergencyContact: get('emergencyContact'),
      emergencyPhone: get('emergencyPhone'),
      emergencyRelation: get('emergencyRelation'),
      allergies: get('allergies'),
      currentMedications: get('currentMedications'),
      medicalHistory: get('medicalHistory'),
      chronicConditions: get('chronicConditions'),
      previousSurgeries: get('previousSurgeries'),
      familyMedicalHistory: get('familyMedicalHistory'),
      primaryCarePhysician: get('primaryCarePhysician'),
      preferredLanguage: get('preferredLanguage'),
      occupation: get('occupation'),
      smokingStatus: get('smokingStatus'),
      alcoholConsumption: get('alcoholConsumption'),
      exerciseFrequency: get('exerciseFrequency'),
      profileCompleted: p.profileCompleted || false,
      profileCompletionPercentage: p.profileCompletionPercentage || 0,
      status: getStatus(),
      createdAt: get('createdAt'),
      updatedAt: get('updatedAt')
    };
  }

  calculateAge(patient: Patient): number | string {
    if (!patient.dateOfBirth) return 'N/A';
    
    const birthDate = new Date(patient.dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      return age - 1;
    }
    
    return age;
  }

  updateCurrentDate(): string {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  onFilterChange(): void {
    this.loadPatients();
  }

  searchPatients(): void {
    if (!this.searchTerm.trim()) {
      this.loadPatients();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.doctorService.searchPatients(this.searchTerm)
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (patients) => {
          console.log('Search results:', patients);
          this.patientData = patients.map((p: any) => this.normalizePatient(p));
          this.applyFilters();
        },
        error: (error) => {
          console.error('Error searching patients:', error);
          this.errorMessage = 'Failed to search patients. Please try again.';
        }
      });
  }

  getStatusClass(status: string | undefined): string {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'inactive':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  get totalPages(): number {
    return Math.ceil(this.filteredPatients.length / this.patientsPerPage);
  }

  get showingFrom(): number {
    return (this.currentPage - 1) * this.patientsPerPage + 1;
  }

  get showingTo(): number {
    return Math.min(this.currentPage * this.patientsPerPage, this.filteredPatients.length);
  }

  get patientsToShow(): Patient[] {
    const start = (this.currentPage - 1) * this.patientsPerPage;
    const end = start + this.patientsPerPage;
    return this.filteredPatients.slice(start, end);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  viewPatient(patientId: string): void {
    this.doctorService.getPatientById(patientId).subscribe({
      next: (patient) => {
        this.selectedPatient = this.normalizePatient(patient);
        this.showPatientModal = true;
      },
      error: (error) => {
        console.error('Error fetching patient details:', error);
        this.errorMessage = 'Failed to fetch patient details.';
      }
    });
  }

  closePatientModal(): void {
    this.showPatientModal = false;
    this.selectedPatient = null;
  }

  messagePatient(patientId: string): void {
    const patient = this.patientData.find(p => p.id === patientId);
    if (patient) {
      this.message.recipient = patient.name;
      this.message.subject = 'Appointment Update';
      this.message.content = '';
      this.showMessageModal = true;
    }
  }

  closeMessageModal(): void {
    this.showMessageModal = false;
    this.message = { recipient: '', subject: '', content: '' };
  }

  sendMessage(): void {
    // This would integrate with a messaging system
    console.log('Sending message:', this.message);
    this.closeMessageModal();
    // You could add a success message here
  }

  refreshPatients(): void {
    this.loadPatients();
  }
} 