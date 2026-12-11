


import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../../../../core/services/admin.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';

interface Patient {
  id: string;
  name: string;
  doctorId?: string;
  category?: string;
  appointmentDate?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'active' | 'inactive';
  phone?: string;
  email?: string;
  address?: string;
  dob?: string;
  dateOfBirth?: string;
  age?: number;
  gender?: string;
  lastVisit?: string;
  diagnosis?: string;
  medicalHistory?: string;
  profileCompleted?: boolean;
  profileCompletionPercentage?: number;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

@Component({
  selector: 'app-patient-management',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './patient-management.component.html',
  styleUrls: ['./patient-management.component.css']
})
export class PatientManagementComponent implements OnInit {
  patientData: Patient[] = [];
  filteredPatients: Patient[] = [];
  currentPage = 1;
  patientsPerPage = 10;
  searchTerm = '';
  selectedStatus = 'all';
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
  showDeleteModal = false;
  patientToDelete: Patient | null = null;
  message = {
    recipient: '',
    subject: '',
    content: ''
  };

  constructor(
    private router: Router,
    private adminService: AdminService
  ) {}

  ngOnInit(): void {
    this.loadPatientsFromDatabase();
    this.updateCurrentDate();
  }

  loadPatientsFromDatabase(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.adminService.getAllPatients()
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (patients) => {
          console.log('Patients loaded from database:', patients);
          this.patientData = patients.map((p: any) => this.normalizePatient(p));
          this.applyFilters();
        },
        error: (error) => {
          console.error('Error loading patients:', error);
          this.errorMessage = 'Failed to load patients from database. Please check your connection and try again.';
          this.patientData = [];
          this.applyFilters();
        }
      });
  }

  // Filtering logic for table columns
  applyFilters(): void {
    this.filteredPatients = this.patientData.filter(patient => {
      const matchesId = this.filters.patientId === '' ||
        (patient.id && patient.id.toLowerCase().includes(this.filters.patientId.toLowerCase()));
      const matchesName = this.filters.name === '' ||
        (patient.name && patient.name.toLowerCase().includes(this.filters.name.toLowerCase()));
      const matchesAge = this.filters.age === '' ||
        (this.calculateAge(patient).toString().includes(this.filters.age));
      const matchesContact = this.filters.contact === '' ||
        (patient.phone && patient.phone.toLowerCase().includes(this.filters.contact.toLowerCase()));
      const matchesDiagnosis = this.filters.diagnosis === '' ||
        (patient.diagnosis && patient.diagnosis.toLowerCase().includes(this.filters.diagnosis.toLowerCase()));
      return matchesId && matchesName && matchesAge && matchesContact && matchesDiagnosis;
    });
    this.currentPage = 1;
  }

  normalizePatient(p: any): Patient {
    // Robust mapping for various property names
    const get = (...keys: string[]) => {
      for (const k of keys) {
        if (p[k] !== undefined && p[k] !== null) return p[k];
      }
      return '';
    };

    const getStatus = () => {
      const s = get('status', 'appointmentStatus', 'profileStatus');
      if (['pending', 'confirmed', 'cancelled', 'active', 'inactive'].includes(s)) return s;
      return 'active';
    };

    return {
      id: get('id', 'patientId', 'patient_id'),
      name: get('name', 'fullName', 'full_name'),
      doctorId: get('doctorId', 'doctor_id', 'doctor'),
      category: get('category', 'department', 'specialty'),
      appointmentDate: get('appointmentDate', 'date', 'appointment_date'),
      status: getStatus(),
      phone: get('phone', 'contact', 'contact_number', 'mobile'),
      email: get('email', 'mail'),
      address: get('address', 'addr', 'location'),
      dob: get('dob', 'dateOfBirth', 'date_of_birth'),
      dateOfBirth: get('dateOfBirth', 'dob', 'date_of_birth'),
      gender: get('gender', 'sex'),
      age: p['age'] || undefined,
      lastVisit: get('lastVisit', 'last_visit', 'lastAppointment'),
      diagnosis: get('diagnosis', 'medicalCondition', 'condition'),
      medicalHistory: get('medicalHistory', 'medical_history'),
      profileCompleted: p['profileCompleted'] || false,
      profileCompletionPercentage: p['profileCompletionPercentage'] || 0,
      createdAt: get('createdAt', 'created_at', 'registrationDate'),
      updatedAt: get('updatedAt', 'updated_at'),
      ...p
    };
  }

  calculateAge(patient: Patient): number | string {
    const dobStr = patient.dob || patient.dateOfBirth;
    if (dobStr) {
      const dob = new Date(dobStr);
      if (!isNaN(dob.getTime())) {
        const diff = Date.now() - dob.getTime();
        const ageDt = new Date(diff);
        return Math.abs(ageDt.getUTCFullYear() - 1970);
      }
    }
    return patient.age !== undefined ? patient.age : '';
  }

  updateCurrentDate(): string {
    const today = new Date();
    return today.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  }

  filterPatients(status: string): void {
    this.selectedStatus = status;
    this.currentPage = 1;

    if (status === 'all') {
      this.filteredPatients = [...this.patientData];
    } else {
      this.filteredPatients = this.patientData.filter(patient => patient.status === status);
    }

    this.applySearchFilter();
  }

  searchPatients(): void {
    this.currentPage = 1;
    this.applySearchFilter();
  }

  private applySearchFilter(): void {
    const term = this.searchTerm.toLowerCase().trim();

    if (term === '' && this.selectedStatus === 'all') {
      this.filteredPatients = [...this.patientData];
      return;
    }

    this.filteredPatients = this.patientData.filter(patient => {
      const matchesStatus = this.selectedStatus === 'all' || patient.status === this.selectedStatus;
      const matchesSearch = term === '' ||
                           patient.id.toLowerCase().includes(term) ||
                           patient.name.toLowerCase().includes(term) ||
                           (patient.email && patient.email.toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }

  getStatusClass(status: string): string {
    switch(status) {
      case 'pending': return 'status-pending';
      case 'confirmed': return 'status-confirmed';
      case 'cancelled': return 'status-cancelled';
      case 'active': return 'status-active';
      case 'inactive': return 'status-inactive';
      default: return '';
    }
  }

  // Pagination methods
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
    const startIndex = (this.currentPage - 1) * this.patientsPerPage;
    return this.filteredPatients.slice(startIndex, startIndex + this.patientsPerPage);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/dashboard']);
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

  // Modal methods
  viewPatient(patientId: string): void {
    this.selectedPatient = this.patientData.find(p => p.id === patientId) || null;
    this.showPatientModal = true;
  }

  closePatientModal(): void {
    this.showPatientModal = false;
    this.selectedPatient = null;
  }

  resetPassword(patient: any): void {
    this.adminService.confirmAndResetPassword(patient.id, patient.name || patient.full_name || patient.email || patient.id);
  }

  messagePatient(patientId: string): void {
    const patient = this.patientData.find(p => p.id === patientId);
    if (patient) {
      this.message.recipient = `${patient.name} (ID: ${patient.id})`;
      this.showMessageModal = true;
    }
  }

  closeMessageModal(): void {
    this.showMessageModal = false;
    this.message = { recipient: '', subject: '', content: '' };
  }

  sendMessage(): void {
    if (!this.message.subject.trim() || !this.message.content.trim()) {
      alert('Please fill in both subject and message fields');
      return;
    }

    // In a real app, you would call the admin service here
    console.log('Message sent:', this.message);
    alert('Message sent successfully!');
    this.closeMessageModal();
  }

  // Delete functionality
  confirmDeletePatient(patient: Patient): void {
    this.patientToDelete = patient;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.patientToDelete = null;
  }

  deletePatient(): void {
    if (!this.patientToDelete) return;

    const patientId = this.patientToDelete.id;
    this.isLoading = true;

    this.adminService.deletePatient(patientId)
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response) => {
          console.log('Patient deleted successfully:', response);

          // Remove from local arrays
          this.patientData = this.patientData.filter(p => p.id !== patientId);
          this.applyFilters();

          this.closeDeleteModal();
          alert('Patient deleted successfully!');
        },
        error: (error) => {
          console.error('Error deleting patient:', error);

          // For demo purposes, remove from local array even if API fails
          this.patientData = this.patientData.filter(p => p.id !== patientId);
          this.applyFilters();

          this.closeDeleteModal();
          alert('Patient deleted from local view. API call failed.');
        }
      });
  }

  // Refresh data
  refreshPatients(): void {
    this.loadPatientsFromDatabase();
  }
}
