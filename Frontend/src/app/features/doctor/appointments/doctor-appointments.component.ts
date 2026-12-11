import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AppointmentService } from '../../../core/services/appointment.service';
import { PatientProfileService, PatientProfile } from '../../../core/services/patient-profile.service';
import { ProfileService } from '../../../core/services/profile.service';
import { AuthService } from '../../../core/services/auth.service';
import { Appointment, AppointmentStatus } from '../../../core/models/appointment.model';

@Component({
  selector: 'app-doctor-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './doctor-appointments.component.html',
  styleUrls: ['./doctor-appointments.component.css']
})
export class DoctorAppointmentsComponent implements OnInit, OnDestroy {
  appointments: Appointment[] = [];
  filteredAppointments: Appointment[] = [];
  isLoading: boolean = false;
  AppointmentStatus = AppointmentStatus;
  currentDoctor: any = null;

  // Pagination
  paginatedAppointments: Appointment[] = [];
  currentPage: number = 1;
  pageSize: number = 5;
  totalPages: number = 1;

  // Filters
  statusFilter: string = 'all';
  searchTerm: string = '';
  dateFilter: string = '';

  // Profile modals
  showPatientProfileModal: boolean = false;
  selectedPatientProfile: any = null;
  loadingPatientProfile: boolean = false;

  // Statistics
  stats = {
    total: 0,
    pending: 0,
    confirmed: 0,
    cancelled: 0,
    completed: 0,
    noShow: 0
  };

  constructor(
    private appointmentService: AppointmentService,
    private patientProfileService: PatientProfileService,
    private profileService: ProfileService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadCurrentDoctor();
    this.loadAppointments();
  }

  ngOnDestroy(): void {
    // Clean up subscriptions if needed
  }

  loadCurrentDoctor(): void {
    this.authService.getCurrentUser().subscribe(user => {
      this.currentDoctor = user;
      console.log('Current doctor:', user);
    });
  }

  loadAppointments(): void {
    if (!this.currentDoctor) {
      console.log('No current doctor found, waiting...');
      return;
    }

    this.isLoading = true;
    console.log('Loading appointments for doctor:', this.currentDoctor.id);
    
    // Use the appointment service to get doctor-specific appointments
    this.appointmentService.getDoctorAppointments(this.currentDoctor.id).subscribe({
      next: (appointments) => {
        console.log('Received appointments for doctor:', appointments);
        this.appointments = appointments.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        this.calculateStats();
        this.applyFilters();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading appointments:', error);
        this.isLoading = false;
      }
    });
  }

  getPatientProfileImage(patientId: string): string | null {
    return null; // Simplified for now
  }

  calculateStats(): void {
    this.stats = {
      total: this.appointments.length,
      pending: this.appointments.filter(apt => apt.status === AppointmentStatus.PENDING).length,
      confirmed: this.appointments.filter(apt => apt.status === AppointmentStatus.CONFIRMED).length,
      cancelled: this.appointments.filter(apt => apt.status === AppointmentStatus.CANCELLED).length,
      completed: this.appointments.filter(apt => apt.status === AppointmentStatus.COMPLETED).length,
      noShow: this.appointments.filter(apt => apt.status === AppointmentStatus.NO_SHOW).length
    };
  }

  applyFilters(): void {
    let filtered = [...this.appointments];

    // Apply search filter
    if (this.searchTerm) {
      const search = this.searchTerm.toLowerCase();
      filtered = filtered.filter(apt =>
        apt.patientName?.toLowerCase().includes(search) ||
        apt.patientEmail?.toLowerCase().includes(search) ||
        apt.purpose?.toLowerCase().includes(search)
      );
    }

    // Apply status filter
    if (this.statusFilter !== 'all') {
      filtered = filtered.filter(apt => apt.status === this.statusFilter);
    }

    // Apply date filter
    if (this.dateFilter) {
      filtered = filtered.filter(apt => apt.appointmentDate === this.dateFilter);
    }

    this.filteredAppointments = filtered;
    this.updatePagination();
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  updatePagination(): void {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedAppointments = this.filteredAppointments.slice(startIndex, endIndex);
    this.totalPages = Math.ceil(this.filteredAppointments.length / this.pageSize);
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.updatePagination();
    }
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.updatePagination();
    }
  }

  // Status formatting methods
  getStatusColor(status: string): string {
    switch (status) {
      case AppointmentStatus.PENDING:
        return 'bg-yellow-100 text-yellow-800';
      case AppointmentStatus.CONFIRMED:
        return 'bg-green-100 text-green-800';
      case AppointmentStatus.CANCELLED:
        return 'bg-red-100 text-red-800';
      case AppointmentStatus.COMPLETED:
        return 'bg-blue-100 text-blue-800';
      case AppointmentStatus.NO_SHOW:
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case AppointmentStatus.PENDING:
        return 'fas fa-clock';
      case AppointmentStatus.CONFIRMED:
        return 'fas fa-check-circle';
      case AppointmentStatus.CANCELLED:
        return 'fas fa-times-circle';
      case AppointmentStatus.COMPLETED:
        return 'fas fa-calendar-check';
      case AppointmentStatus.NO_SHOW:
        return 'fas fa-exclamation-triangle';
      default:
        return 'fas fa-question-circle';
    }
  }

  // Date and time formatting
  formatDate(date: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  formatTime(time: string): string {
    if (!time) return 'N/A';
    // "14:00:00" -> "02:00 PM" (matches the rest of the app)
    const m = String(time).match(/^(\d{1,2}):(\d{2})/);
    if (!m) return time;
    const h = parseInt(m[1], 10);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(h12).padStart(2, '0')}:${m[2]} ${suffix}`;
  }

  // Patient profile modal methods
  viewPatientProfile(patientId: string, patientName: string): void {
    this.loadingPatientProfile = true;
    this.showPatientProfileModal = true;
    
    // Try to get the patient data from the patient table first
    this.patientProfileService.getPatientDataById(patientId).subscribe({
      next: (profile) => {
        if (profile) {
          this.selectedPatientProfile = profile;
          this.loadingPatientProfile = false;
        } else {
          // If no profile found, create a basic profile from appointment data
          this.createBasicPatientProfile(patientId, patientName);
        }
      },
      error: (error) => {
        console.error('Error loading patient data from backend:', error);
        // Create a basic profile from appointment data as fallback
        this.createBasicPatientProfile(patientId, patientName);
      }
    });
  }

  // Create a basic patient profile from appointment data when backend profile is not available
  private createBasicPatientProfile(patientId: string, patientName: string): void {
    // Find the appointment to get patient details
    const appointment = this.appointments.find(apt => apt.patientId === patientId);
    
    if (appointment) {
      const basicProfile = {
        id: patientId,
        email: appointment.patientEmail || 'Not available',
        fullName: patientName,
        phone: appointment.patientPhone || 'Not available',
        dateOfBirth: 'Not provided',
        gender: 'Not provided',
        bloodType: 'Not provided',
        address: 'Not provided',
        city: 'Not provided',
        state: 'Not provided',
        zipCode: 'Not provided',
        country: 'Not provided',
        emergencyContactName: 'Not provided',
        emergencyContactPhone: 'Not provided',
        emergencyContactRelation: 'Not provided',
        allergies: 'Not provided',
        currentMedications: 'Not provided',
        medicalHistory: 'Not provided',
        chronicConditions: 'Not provided',
        previousSurgeries: 'Not provided',
        familyMedicalHistory: 'Not provided',
        primaryCarePhysician: 'Not provided',
        preferredLanguage: 'English',
        occupation: 'Not provided',
        smokingStatus: 'Not provided',
        alcoholConsumption: 'Not provided',
        exerciseFrequency: 'Not provided',
        profileCompleted: false,
        profileCompletionPercentage: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        // Add current appointment details
        currentAppointment: appointment
      };
      
      this.selectedPatientProfile = basicProfile;
      this.loadingPatientProfile = false;
    } else {
      // If no appointment found, create minimal profile
      const minimalProfile = {
        id: patientId,
        email: 'Not available',
        fullName: patientName,
        phone: 'Not available',
        dateOfBirth: 'Not provided',
        gender: 'Not provided',
        bloodType: 'Not provided',
        address: 'Not provided',
        city: 'Not provided',
        state: 'Not provided',
        zipCode: 'Not provided',
        country: 'Not provided',
        emergencyContactName: 'Not provided',
        emergencyContactPhone: 'Not provided',
        emergencyContactRelation: 'Not provided',
        allergies: 'Not provided',
        currentMedications: 'Not provided',
        medicalHistory: 'Not provided',
        chronicConditions: 'Not provided',
        previousSurgeries: 'Not provided',
        familyMedicalHistory: 'Not provided',
        primaryCarePhysician: 'Not provided',
        preferredLanguage: 'English',
        occupation: 'Not provided',
        smokingStatus: 'Not provided',
        alcoholConsumption: 'Not provided',
        exerciseFrequency: 'Not provided',
        profileCompleted: false,
        profileCompletionPercentage: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      this.selectedPatientProfile = minimalProfile;
      this.loadingPatientProfile = false;
    }
  }

  closePatientProfileModal(): void {
    this.showPatientProfileModal = false;
    this.selectedPatientProfile = null;
  }

  // Appointment actions
  approveAppointment(appointmentId: string): void {
    this.appointmentService.updateAppointmentStatus(appointmentId, AppointmentStatus.CONFIRMED).subscribe({
      next: () => {
        console.log('Appointment approved successfully');
        this.loadAppointments();
      },
      error: (error) => {
        console.error('Error approving appointment:', error);
      }
    });
  }

  cancelAppointment(appointmentId: string): void {
    this.appointmentService.updateAppointmentStatus(appointmentId, AppointmentStatus.CANCELLED).subscribe({
      next: () => {
        console.log('Appointment cancelled successfully');
        this.loadAppointments();
      },
      error: (error) => {
        console.error('Error cancelling appointment:', error);
      }
    });
  }

  updateAppointmentStatus(appointmentId: string, status: AppointmentStatus): void {
    this.appointmentService.updateAppointmentStatus(appointmentId, status).subscribe({
      next: () => {
        console.log(`Appointment status updated to ${status} successfully`);
        this.loadAppointments();
      },
      error: (error) => {
        console.error('Error updating appointment status:', error);
      }
    });
  }

  viewAppointment(appointment: Appointment): void {
    this.viewPatientProfile(appointment.patientId, appointment.patientName);
  }

  // Age calculation for patient profile
  calculateAge(dateOfBirth: string): string {
    if (!dateOfBirth || dateOfBirth === 'Not provided') return 'N/A';
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      return `${age - 1} years`;
    }
    return `${age} years`;
  }

  // Export functionality
  exportAppointments(): void {
    const csvContent = this.generateCSV();
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doctor-appointments-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  generateCSV(): string {
    const headers = ['Patient Name', 'Patient Email', 'Date', 'Time', 'Purpose', 'Status'];
    const rows = this.appointments.map(apt => [
      apt.patientName,
      apt.patientEmail,
      this.formatDate(apt.appointmentDate),
      this.formatTime(apt.appointmentTime),
      apt.purpose,
      apt.status
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
} 