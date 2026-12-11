import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AppointmentService } from '../../../../core/services/appointment.service';
import { PatientProfileService, PatientProfile } from '../../../../core/services/patient-profile.service';
import { ProfileService } from '../../../../core/services/profile.service';
import { Appointment, AppointmentStatus } from '../../../../core/models/appointment.model';

@Component({
  selector: 'app-admin-appointment-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-appointment-management.component.html',
  styleUrls: ['./admin-appointment-management.component.css']
})
export class AdminAppointmentManagementComponent implements OnInit, OnDestroy {
getAppointmentDate(arg0: any) {
throw new Error('Method not implemented.');
}
  appointments: Appointment[] = [];
  filteredAppointments: Appointment[] = [];
  isLoading: boolean = false;
  AppointmentStatus = AppointmentStatus;

  // Pagination
  paginatedAppointments: Appointment[] = [];
  currentPage: number = 1;
  pageSize: number = 5;
  totalPages: number = 1;

  // Reschedule requests
  rescheduleRequests: any[] = [];

  // Filters
  statusFilter: string = 'all';
  searchTerm: string = '';
  dateFilter: string = '';

  // Profile modals
  showPatientProfileModal: boolean = false;
  showDoctorProfileModal: boolean = false;
  selectedPatientProfile: any = null;
  selectedDoctorProfile: any = null;
  loadingPatientProfile: boolean = false;

  // Patient profile images cache
  patientProfileImages: { [patientId: string]: string | null } = {};

  // Change doctor modal and form state
  showChangeDoctorModal: boolean = false;
  changeDoctorForm = {
    newDoctorId: '',
    newSlotId: '',
    reason: ''
  };
  availableDoctors: any[] = [];
  availableSlotsForNewDoctor: any[] = [];
  selectedAppointmentForChange: any = null;
  isSubmittingChangeDoctor: boolean = false;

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
    private profileService: ProfileService
  ) {}

  ngOnInit(): void {
    this.loadAppointments();
    this.loadRescheduleRequests();
  }

  ngOnDestroy(): void {
    // Clean up image URLs to prevent memory leaks
    Object.values(this.patientProfileImages).forEach(imageUrl => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    });
  }

  loadAppointments(): void {
    this.isLoading = true;
    console.log('Loading appointments in admin appointment management...');
    this.appointmentService.getAllAppointments().subscribe({
      next: (appointments) => {
        console.log('Initial load - received appointments:', appointments);
        this.appointments = appointments.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        this.calculateStats();
        this.applyFilters();
        this.loadPatientProfileImages();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading appointments:', error);
        this.isLoading = false;
      }
    });
  }

  // Load patient profile images for all appointments
  loadPatientProfileImages(): void {
    const uniquePatientIds = [...new Set(this.appointments.map(apt => apt.patientId))];

    uniquePatientIds.forEach(patientId => {
      if (!this.patientProfileImages[patientId]) {
        this.loadPatientProfileImage(patientId);
      }
    });
  }

  // Load individual patient profile image
  loadPatientProfileImage(patientId: string): void {
    this.patientProfileService.getProfileImage(patientId).subscribe({
      next: (blob) => {
        const imageUrl = URL.createObjectURL(blob);
        this.patientProfileImages[patientId] = imageUrl;
      },
      error: (error) => {
        console.log('No profile image found for patient:', patientId, error);
        // Keep the default placeholder if no image is found
        this.patientProfileImages[patientId] = null;
      }
    });
  }

  // Get patient profile image URL
  getPatientProfileImage(patientId: string): string | null {
    return this.patientProfileImages[patientId] || null;
  }

  calculateStats(): void {
    this.stats.total = this.appointments.length;
    this.stats.pending = this.appointments.filter(a => a.status === AppointmentStatus.PENDING).length;
    this.stats.confirmed = this.appointments.filter(a => a.status === AppointmentStatus.CONFIRMED).length;
    this.stats.cancelled = this.appointments.filter(a => a.status === AppointmentStatus.CANCELLED).length;
    this.stats.completed = this.appointments.filter(a => a.status === AppointmentStatus.COMPLETED).length;
    this.stats.noShow = this.appointments.filter(a => a.status === AppointmentStatus.NO_SHOW).length;
  }

  applyFilters(): void {
    this.filteredAppointments = this.appointments.filter(appointment => {
      const matchesStatus = this.statusFilter === 'all' || appointment.status === this.statusFilter;
      const matchesSearch = this.searchTerm === '' ||
        appointment.patientName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        appointment.doctorName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        appointment.purpose.toLowerCase().includes(this.searchTerm.toLowerCase());
      const matchesDate = this.dateFilter === '' || appointment.appointmentDate === this.dateFilter;

      return matchesStatus && matchesSearch && matchesDate;
    });
    this.setupPagination();
  }
  // Pagination logic
  setupPagination(): void {
    this.totalPages = Math.ceil(this.filteredAppointments.length / this.pageSize) || 1;
    this.currentPage = Math.min(this.currentPage, this.totalPages);
    const startIdx = (this.currentPage - 1) * this.pageSize;
    const endIdx = startIdx + this.pageSize;
    this.paginatedAppointments = this.filteredAppointments.slice(startIdx, endIdx);
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.setupPagination();
    }
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.setupPagination();
    }
  }

  // Reschedule requests logic
  loadRescheduleRequests(): void {
    this.appointmentService.getAllRescheduleRequests().subscribe({
      next: (requests) => {
        this.rescheduleRequests = requests;
        console.log('Loaded reschedule requests:', requests);
      },
      error: (error) => {
        console.error('Error loading reschedule requests:', error);
        this.rescheduleRequests = [];
      }
    });
  }

  approveReschedule(req: any): void {
    this.appointmentService.approveRescheduleRequest(req.id).subscribe({
      next: (response) => {
        this.showNotification('Reschedule request approved successfully', 'success');
        this.loadAppointments(); // Refresh appointments
        this.loadRescheduleRequests(); // Refresh reschedule requests
      },
      error: (error) => {
        console.error('Error approving reschedule request:', error);
        const errorMessage = error?.error?.message || 'Failed to approve reschedule request';
        this.showNotification(errorMessage, 'error');
      }
    });
  }

  rejectReschedule(req: any): void {
    const rejectionReason = prompt('Please provide a reason for rejection:');
    if (rejectionReason === null) return; // User cancelled

    this.appointmentService.rejectRescheduleRequest(req.id, rejectionReason).subscribe({
      next: (response) => {
        this.showNotification('Reschedule request rejected successfully', 'success');
        this.loadAppointments(); // Refresh appointments
        this.loadRescheduleRequests(); // Refresh reschedule requests
      },
      error: (error) => {
        console.error('Error rejecting reschedule request:', error);
        const errorMessage = error?.error?.message || 'Failed to reject reschedule request';
        this.showNotification(errorMessage, 'error');
      }
    });
  }

  canApproveReschedule(req: any): boolean {
    return req.rescheduleStatus === 'REQUESTED';
  }

  // cancelReschedule(req: any): void {
  //   req.status = 'RESCHEDULE_CANCELLED';
  //   this.showNotification('Reschedule request cancelled.', 'success');
  //   this.removeRescheduleRequest(req);
  // }

  // Remove unused methods - no longer needed with backend API
  // removeRescheduleRequest(req: any): void {
  //   this.rescheduleRequests = this.rescheduleRequests.filter(r => r !== req);
  //   localStorage.setItem('rescheduleRequests', JSON.stringify(this.rescheduleRequests));
  // }

  onFilterChange(): void {
    this.applyFilters();
  }

  approveAppointment(appointmentId: string): void {
    if (confirm('Are you sure you want to approve this appointment?')) {
      this.appointmentService.updateAppointmentStatus(appointmentId, AppointmentStatus.CONFIRMED).subscribe({
        next: (success: boolean) => {
          if (success) {
            this.showNotification('Appointment approved successfully', 'success');
            this.loadAppointments(); // Refresh from backend
          } else {
            this.showNotification('Failed to approve appointment', 'error');
          }
        },
        error: (error: any) => {
          console.error('Error approving appointment:', error);
          this.showNotification('Failed to approve appointment', 'error');
        }
      });
    }
  }

  findSlot(slotId: string): any {
  const schedulesStr = localStorage.getItem('doctorSchedules');
  const schedules = schedulesStr ? JSON.parse(schedulesStr) : {};

  for (const doctorId in schedules) {
    if (schedules.hasOwnProperty(doctorId)) {
      for (const date in schedules[doctorId]) {
        if (schedules[doctorId].hasOwnProperty(date)) {
          const slot = schedules[doctorId][date].find((s: any) => s.id === slotId);
          if (slot) return slot;
        }
      }
    }
  }
  return null;
}


  cancelAppointment(appointmentId: string): void {
    if (confirm('Are you sure you want to cancel this appointment?')) {
      this.appointmentService.updateAppointmentStatus(appointmentId, AppointmentStatus.CANCELLED).subscribe({
        next: (success: boolean) => {
          if (success) {
            this.showNotification('Appointment cancelled successfully', 'success');
            this.loadAppointments(); // Refresh from backend
          } else {
            this.showNotification('Failed to cancel appointment', 'error');
          }
        },
        error: (error: any) => {
          console.error('Error cancelling appointment:', error);
          this.showNotification('Failed to cancel appointment', 'error');
        }
      });
    }
  }

  updateAppointmentStatus(appointmentId: string, status: AppointmentStatus): void {
    const statusText = status.toLowerCase();
    if (confirm(`Are you sure you want to mark this appointment as ${statusText}?`)) {
      this.appointmentService.updateAppointmentStatus(appointmentId, status).subscribe({
        next: (success: boolean) => {
          if (success) {
            this.showNotification(`Appointment marked as ${statusText}`, 'success');
            this.loadAppointments(); // Refresh from backend
          } else {
            this.showNotification(`Failed to update appointment status`, 'error');
          }
        },
        error: (error: any) => {
          console.error('Error updating appointment status:', error);
          this.showNotification('Failed to update appointment status', 'error');
        }
      });
    }
  }

  getStatusColor(status: AppointmentStatus): string {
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

  getStatusIcon(status: AppointmentStatus): string {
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

  formatTime(time: string): string {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  exportAppointments(): void {
    const csvData = this.generateCSVData();
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `appointments_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  generateCSVData(): string {
    const headers = [
      'Appointment ID',
      'Patient Name',
      'Patient Email',
      'Doctor Name',
      'Specialization',
      'Date',
      'Time',
      'Purpose',
      'Status',
      'Insurance Provider',
      'Created At'
    ];

    const rows = this.filteredAppointments.map(appointment => [
      appointment.id,
      appointment.patientName,
      appointment.patientEmail,
      appointment.doctorName,
      appointment.doctorSpecialization,
      appointment.appointmentDate,
      appointment.appointmentTime,
      appointment.purpose,
      appointment.status,
      appointment.insuranceProvider || '',
      new Date(appointment.createdAt).toLocaleString()
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  // View appointment details - now opens patient profile modal
  viewAppointment(appointment: Appointment): void {
    // Open patient profile modal when viewing appointment details
    this.viewPatientProfile(appointment.patientId, appointment.patientName, appointment);
  }

  // Group appointments by weekday for the current week
  getWeeklyAppointments(): { [day: string]: Appointment[] } {
    const today = new Date();
    const dayOfWeek = today.getDay();
    // Monday as start of week
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
    monday.setHours(0, 0, 0, 0);
    const result: { [day: string]: Appointment[] } = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: []
    };
    this.filteredAppointments.forEach(appointment => {
      const date = new Date(appointment.appointmentDate);
      date.setHours(0, 0, 0, 0);
      const diff = Math.floor((date.getTime() - monday.getTime()) / (1000 * 60 * 60 * 24));
      if (diff >= 0 && diff < 7) {
        const dayName = [
          'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
        ][diff];
        result[dayName].push(appointment);
      }
    });
    return result;
  }

  // Get date for specific day index (0 = Monday, 1 = Tuesday, etc.)
  getDayDate(dayIndex: number): string {
    const today = new Date();
    const currentWeekStart = new Date(today);
    currentWeekStart.setDate(today.getDate() - today.getDay() + 1); // Start from Monday

    const targetDate = new Date(currentWeekStart);
    targetDate.setDate(currentWeekStart.getDate() + dayIndex);
    return targetDate.toISOString().split('T')[0];
  }

  private showNotification(message: string, type: 'success' | 'error'): void {
    // Simple alert for now - can be replaced with a proper notification system
    alert(message);
  }
  // Profile viewing methods
  viewPatientProfile(patientId: string, patientName: string, appointment?: Appointment): void {
    console.log('Viewing patient profile for:', patientId, patientName);

    // Set loading state
    this.loadingPatientProfile = true;
    this.selectedPatientProfile = null;
    this.showPatientProfileModal = true;

    // Load patient profile image if not already loaded
    if (!this.patientProfileImages[patientId]) {
      this.loadPatientProfileImage(patientId);
    }

    // Fetch patient profile from backend patient table
    this.patientProfileService.getPatientProfile(patientId).subscribe({
      next: (profile: PatientProfile | null) => {
        this.loadingPatientProfile = false;
        if (profile) {
          // Map backend profile to UI profile
          this.selectedPatientProfile = {
            id: profile.id || patientId,
            name: profile.fullName || profile.full_name || profile.name || patientName,
            email: profile.email || '-',
            phone: profile.phone || profile.contact_number || '-',
            dateOfBirth: profile.dateOfBirth || '-',
            gender: profile.gender || '-',
            address: profile.address || '-',
            bloodType: profile.bloodType || '-',
            allergies: profile.allergies || '-',
            medications: profile.currentMedications || '-',
            medicalHistory: profile.medicalHistory || '-',
            emergencyContact: profile.emergencyContactName || '-',
            emergencyPhone: profile.emergencyContactPhone || '-',
            emergencyRelation: profile.emergencyContactRelation || '-',
            insurance: '-',
            policyNumber: '-',
            patientIdNumber: '-',
            registrationDate: profile.createdAt || '-',
            profileCompleted: profile.profileCompleted || false,
            currentAppointment: appointment || null,
            medicalRecords: this.getPatientMedicalRecords(patientId)
          };
          this.showPatientProfileModal = true;
        } else {
          // Fallback: create minimal profile from appointment data
          if (appointment) {
            this.selectedPatientProfile = {
              id: patientId,
              name: patientName,
              email: appointment.patientEmail || '-',
              phone: appointment.patientPhone || '-',
              dateOfBirth: '-',
              gender: '-',
              address: '-',
              bloodType: '-',
              allergies: '-',
              medications: '-',
              medicalHistory: '-',
              emergencyContact: '-',
              emergencyPhone: '-',
              emergencyRelation: '-',
              insurance: appointment.insuranceProvider || '-',
              policyNumber: '-',
              patientIdNumber: appointment.patientIdNumber || '-',
              registrationDate: '-',
              profileCompleted: false,
              currentAppointment: appointment
            };
            this.showPatientProfileModal = true;
          } else {
            alert(`Patient profile not found for ID: ${patientId}\nPatient Name: ${patientName}`);
          }
        }
      },
      error: (err) => {
        this.loadingPatientProfile = false;
        alert(`Error fetching patient profile from backend: ${err?.message || err}`);
      }
    });
  }

  viewDoctorProfile(doctorId: string, doctorName: string): void {
    console.log('Viewing doctor profile for:', doctorId, doctorName);
    this.selectedDoctorProfile = null;
    this.showDoctorProfileModal = true;
    this.profileService.getDoctorProfileByDoctorId(doctorId).subscribe({
      next: (doctor: any) => {
        if (doctor) {
          this.selectedDoctorProfile = {
            id: doctor.id || doctorId,
            name: doctor.full_name || doctor.name || doctorName,
            email: doctor.email || '-',
            phone: doctor.contact_number || '-',
            specialization: doctor.department || doctor.specialization || '-',
            qualification: doctor.qualification || '-',
            experience: doctor.experience || '-',
            department: doctor.department || '-',
            licenseNumber: doctor.licence_key || '-',
            consultationFee: doctor.consultationFee || '-',
            status: doctor.status || '-',
            profileImage: doctor.avatar || '/assets/doctors/default-doctor.jpg',
            joinDate: doctor.created_at || doctor.createdAt || '-'
          };
          this.showDoctorProfileModal = true;
        } else {
          alert('Doctor profile not found');
        }
      },
      error: (err) => {
        alert('Error fetching doctor profile: ' + (err?.message || err));
      }
    });
  }

  closePatientProfileModal(): void {
    this.showPatientProfileModal = false;
    this.loadingPatientProfile = false;
    // Clear the profile data completely
    this.selectedPatientProfile = null;
  }

  closeDoctorProfileModal(): void {
    this.showDoctorProfileModal = false;
    this.selectedDoctorProfile = null;
  }
  // Utility methods for profile display
  calculateAge(dateOfBirth: string): string {
    if (!dateOfBirth || dateOfBirth === 'Not provided' || dateOfBirth === 'Not available') {
      return 'Not available';
    }

    try {
      const today = new Date();
      const birthDate = new Date(dateOfBirth);

      // Check if the date is valid
      if (isNaN(birthDate.getTime())) {
        return 'Invalid date';
      }

      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();

      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }

      // Check for reasonable age range
      if (age < 0 || age > 150) {
        return 'Invalid age';
      }

      return age.toString() + ' years old';
    } catch (e) {
      console.error('Error calculating age:', e);
      return 'Not available';
    }
  }

  formatExperience(experience: any): string {
    if (!experience || experience === 'Not provided') return 'Not provided';
    return typeof experience === 'number' ? `${experience} years` : experience.toString();
  }
  formatDate(dateString: string): string {
    if (!dateString || dateString === 'Not available' || dateString === 'Not provided') {
      return 'Not available';
    }

    try {
      const date = new Date(dateString);

      // Check if the date is valid
      if (isNaN(date.getTime())) {
        return 'Invalid date';
      }

      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      console.error('Error formatting date:', e);
      return 'Not available';
    }
  }

  // Get patient medical records (completed appointments)
  getPatientMedicalRecords(patientId: string): any[] {
    try {
      // Get all appointments for this patient
      const allAppointments = this.appointments.filter(apt =>
        apt.patientId === patientId ||
        apt.patientId.toString() === patientId.toString()
      );

      // Filter for completed appointments only
      const completedAppointments = allAppointments.filter(apt =>
        apt.status === AppointmentStatus.COMPLETED
      );

      // Transform to medical records format
      return completedAppointments.map(apt => ({
        id: apt.id,
        date: apt.appointmentDate,
        time: apt.appointmentTime,
        doctorName: apt.doctorName,
        doctorId: apt.doctorId,
        specialization: apt.doctorSpecialization,
        purpose: apt.purpose,
        notes: apt.notes || 'No notes recorded',
        duration: apt.duration || 30,
        completedAt: apt.updatedAt || apt.createdAt
      }));
    } catch (error) {
      console.error('Error getting patient medical records:', error);
      return [];
    }
  }

  // Book re-appointment with same doctor
  bookReAppointment(doctorId: string, doctorName: string, patientId: string): void {
    // Close the patient profile modal
    this.closePatientProfileModal();

    // Navigate to appointment booking with pre-filled doctor information
    // Since we're in admin panel, we can redirect to patient booking with query params
    const queryParams = new URLSearchParams({
      doctorId: doctorId,
      doctorName: doctorName,
      patientId: patientId,
      reappointment: 'true'
    });

    // For now, show a confirmation and instruction
    const message = `Re-appointment booking initiated for:\n\nDoctor: ${doctorName}\nPatient ID: ${patientId}\n\nThe patient will be redirected to the booking page with the doctor pre-selected.`;

    if (confirm(message + '\n\nProceed with re-appointment booking?')) {
      // Store the re-appointment data in localStorage for the booking component
      const reAppointmentData = {
        doctorId: doctorId,
        doctorName: doctorName,
        patientId: patientId,
        timestamp: new Date().toISOString()
      };

      localStorage.setItem('reAppointmentData', JSON.stringify(reAppointmentData));

      // Open patient booking URL in a new tab/window
      const bookingUrl = `${window.location.origin}/user/appointment-booking?doctorId=${doctorId}&doctorName=${encodeURIComponent(doctorName)}&patientId=${patientId}`;
      window.open(bookingUrl, '_blank');

      this.showNotification('Re-appointment booking page opened. The doctor has been pre-selected for the patient.', 'success');
    }
  }

  // Get reschedule reason without prefix and format with structured layout
  getRescheduleReason(notes: string): string {
    if (!notes) return '';

    // Remove "Reschedule Request Reason:" prefix if present
    const prefix = 'Reschedule Request Reason:';
    let reason = notes;
    if (notes.includes(prefix)) {
      reason = notes.replace(prefix, '').trim();
    }

    // Parse and structure the reason text according to the requested format
    let formattedReason = '';

    // Extract main reason
    const reasonMatch = reason.match(/Reason:\s*(.*?)(?=\s*(?:Doctor Changed:|Auto-reassigned|$))/i);
    if (reasonMatch) {
      formattedReason += `Reason -- ${reasonMatch[1].trim()}\n`;
    }

    // Extract doctor change information
    const doctorChangedMatch = reason.match(/Doctor Changed:\s*(.*?)(?=\s*(?:Auto-reassigned|$))/i);
    if (doctorChangedMatch) {
      formattedReason += `Doctor Changed -- ${doctorChangedMatch[1].trim()}\n`;
    }

    // Extract auto-reassignment information
    const autoReassignedMatch = reason.match(/Auto-reassigned\s*(.*?)(?=\s*$)/i);
    if (autoReassignedMatch) {
      formattedReason += `Auto Reassigned means -- ${autoReassignedMatch[1].trim()}\n`;
    }

    // If no structured parsing worked, fall back to the original text with basic formatting
    if (!formattedReason.trim()) {
      formattedReason = reason
        .replace(/\s*\.\s*/g, '.\n')
        .replace(/\s*Reason:\s*/g, '\nReason -- ')
        .replace(/\s*Doctor Changed:\s*/g, '\nDoctor Changed -- ')
        .replace(/\s*Auto-reassigned\s*/g, '\nAuto Reassigned means -- ')
        .trim();
    }

    return formattedReason.trim();
  }

  // Debug method to check localStorage structure
  debugLocalStorage(): void {
    console.log('=== DEBUG: LocalStorage Data ===');

    const patients = JSON.parse(localStorage.getItem('patients') || '[]');
    console.log('Patients in localStorage:', patients);

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    console.log('Users in localStorage:', users);

    const appointments = JSON.parse(localStorage.getItem('appointments') || '[]');
    console.log('Appointments in localStorage:', appointments);

    console.log('=== End Debug ===');
  }

  // Open change doctor modal
  openChangeDoctorModal(appointment: any): void {
    this.selectedAppointmentForChange = appointment;
    this.showChangeDoctorModal = true;
    this.changeDoctorForm = { newDoctorId: '', newSlotId: '', reason: '' };
    this.availableDoctors = [];
    this.availableSlotsForNewDoctor = [];

    // Load available doctors (excluding current doctor)
    this.loadAvailableDoctors(appointment.doctorId);
  }

  // Close change doctor modal
  closeChangeDoctorModal(): void {
    this.showChangeDoctorModal = false;
    this.selectedAppointmentForChange = null;
    this.isSubmittingChangeDoctor = false;
  }

  // Load available doctors for change
  loadAvailableDoctors(excludeDoctorId: string): void {
    this.appointmentService.getAllDoctors().subscribe({
      next: (doctors) => {
        this.availableDoctors = doctors.filter(doctor => doctor.id !== excludeDoctorId);
        console.log('Available doctors for change:', this.availableDoctors);
      },
      error: (error) => {
        console.error('Error loading available doctors:', error);
        this.showNotification('Error loading available doctors', 'error');
      }
    });
  }

  // Handle new doctor selection
  onNewDoctorChange(): void {
    if (!this.changeDoctorForm.newDoctorId || !this.selectedAppointmentForChange) {
      this.availableSlotsForNewDoctor = [];
      return;
    }

    // Enhanced debugging to understand the date issue
    console.log('🔍 DEBUG: Full selectedAppointmentForChange object:', this.selectedAppointmentForChange);
    console.log('🔍 DEBUG: Raw appointmentDate value:', this.selectedAppointmentForChange.appointmentDate);
    console.log('🔍 DEBUG: Type of appointmentDate:', typeof this.selectedAppointmentForChange.appointmentDate);

    // Format the appointment date to YYYY-MM-DD format for the backend
    let appointmentDate = this.selectedAppointmentForChange.appointmentDate;

    // Enhanced date formatting logic with timezone-safe conversion
    if (appointmentDate) {
      if (typeof appointmentDate === 'string') {
        if (appointmentDate.includes('T')) {
          // Handle ISO date format (e.g., "2024-08-02T00:00:00.000Z")
          // Use timezone-safe conversion to avoid date shift
          const date = new Date(appointmentDate);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          appointmentDate = `${year}-${month}-${day}`;
          console.log('🔍 DEBUG: Converted from ISO format to:', appointmentDate);
        } else if (appointmentDate.includes('/')) {
          // Handle MM/DD/YYYY format
          const date = new Date(appointmentDate);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          appointmentDate = `${year}-${month}-${day}`;
          console.log('🔍 DEBUG: Converted from MM/DD/YYYY format to:', appointmentDate);
        } else if (appointmentDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
          // Already in YYYY-MM-DD format
          console.log('🔍 DEBUG: Already in YYYY-MM-DD format:', appointmentDate);
        } else {
          // Try to parse as a date object or other format
          const date = new Date(appointmentDate);
          if (!isNaN(date.getTime())) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            appointmentDate = `${year}-${month}-${day}`;
            console.log('🔍 DEBUG: Converted from other format to:', appointmentDate);
          } else {
            console.error('🔍 DEBUG: Could not parse date:', appointmentDate);
            this.showNotification('Invalid appointment date format', 'error');
            return;
          }
        }
      } else if (appointmentDate instanceof Date) {
        // Handle Date object with timezone-safe conversion
        const year = appointmentDate.getFullYear();
        const month = String(appointmentDate.getMonth() + 1).padStart(2, '0');
        const day = String(appointmentDate.getDate()).padStart(2, '0');
        appointmentDate = `${year}-${month}-${day}`;
        console.log('🔍 DEBUG: Converted from Date object to:', appointmentDate);
      } else {
        console.error('🔍 DEBUG: Unexpected date type:', typeof appointmentDate, appointmentDate);
        this.showNotification('Invalid appointment date type', 'error');
        return;
      }
    } else {
      console.error('🔍 DEBUG: No appointment date found');
      this.showNotification('No appointment date available', 'error');
      return;
    }

    console.log('🔍 DEBUG: Final formatted appointment date for backend:', appointmentDate);
    console.log('🔍 DEBUG: Selected doctor ID:', this.changeDoctorForm.newDoctorId);

    // Load available slots for the new doctor on the appointment date
    this.appointmentService.getAvailableSlotsForReassignment(
      this.changeDoctorForm.newDoctorId,
      appointmentDate
    ).subscribe({
      next: (slots) => {
        this.availableSlotsForNewDoctor = slots;
        console.log('🔍 DEBUG: Available slots for new doctor:', slots);
        console.log('🔍 DEBUG: Number of slots found:', slots.length);

        // Debug: Check if slots have the expected structure
        if (slots.length > 0) {
          console.log('🔍 DEBUG: First slot structure:', slots[0]);
        }
      },
      error: (error) => {
        console.error('🔍 DEBUG: Error loading available slots for new doctor:', error);
        this.availableSlotsForNewDoctor = [];
        this.showNotification('Error loading available slots for the selected doctor', 'error');
      }
    });
  }

  // Submit doctor change
  submitChangeDoctor(): void {
    if (!this.selectedAppointmentForChange) {
      this.showNotification('No appointment selected', 'error');
      return;
    }

    if (!this.changeDoctorForm.newDoctorId || !this.changeDoctorForm.newSlotId) {
      this.showNotification('Please select a new doctor and slot', 'error');
      return;
    }

    this.isSubmittingChangeDoctor = true;

    const changeData = {
      newDoctorId: this.changeDoctorForm.newDoctorId,
      newSlotId: this.changeDoctorForm.newSlotId,
      reason: this.changeDoctorForm.reason.trim() || 'Admin request'
    };

    this.appointmentService.changeAppointmentDoctor(
      this.selectedAppointmentForChange.id,
      changeData
    ).subscribe({
      next: (response) => {
        this.showNotification('Doctor changed successfully', 'success');
        this.closeChangeDoctorModal();
        this.loadAppointments(); // Reload appointments to show updated information
      },
      error: (error) => {
        console.error('Error changing doctor:', error);
        this.isSubmittingChangeDoctor = false;
        const errorMessage = error.error?.message || 'Failed to change doctor';
        this.showNotification(errorMessage, 'error');
      }
    });
  }

  // Reassign appointment to similar doctor
  reassignToSimilarDoctor(appointment: any): void {
    if (confirm(`Reassign appointment to another doctor with the same specialization (${appointment.doctorSpecialization})?`)) {
      const reason = prompt('Reason for reassignment (optional):') || 'Auto-reassignment due to doctor unavailability';

      this.appointmentService.reassignAppointmentToSimilarDoctor(
        appointment.id,
        reason
      ).subscribe({
        next: (response) => {
          this.showNotification('Appointment reassigned successfully', 'success');
          this.loadAppointments(); // Reload appointments to show updated information
        },
        error: (error) => {
          console.error('Error reassigning appointment:', error);
          const errorMessage = error.error?.message || 'Failed to reassign appointment';
          this.showNotification(errorMessage, 'error');
        }
      });
    }
  }

  // Debug method to check appointment date details
  debugAppointmentDate(): void {
    if (!this.selectedAppointmentForChange) {
      console.log('🔍 DEBUG: No appointment selected');
      return;
    }

    console.log('🔍 DEBUG: === APPOINTMENT DATE DEBUG ===');
    console.log('🔍 DEBUG: Full appointment object:', this.selectedAppointmentForChange);
    console.log('🔍 DEBUG: Raw appointmentDate:', this.selectedAppointmentForChange.appointmentDate);
    console.log('🔍 DEBUG: Type of appointmentDate:', typeof this.selectedAppointmentForChange.appointmentDate);

    const rawDate = this.selectedAppointmentForChange.appointmentDate;

    if (rawDate) {
      console.log('🔍 DEBUG: Formatted for display (formatDate):', this.formatDate(rawDate));

      // Try different parsing methods
      try {
        const dateObj = new Date(rawDate);
        console.log('🔍 DEBUG: Parsed as Date object:', dateObj);
        console.log('🔍 DEBUG: Date object isValid:', !isNaN(dateObj.getTime()));
        console.log('🔍 DEBUG: Date object toISOString:', dateObj.toISOString());
        console.log('🔍 DEBUG: Date object toDateString:', dateObj.toDateString());
        console.log('🔍 DEBUG: Date object toLocaleDateString:', dateObj.toLocaleDateString());

        // Check if it's today's date using timezone-safe conversion
        const today = new Date();
        const todayYear = today.getFullYear();
        const todayMonth = String(today.getMonth() + 1).padStart(2, '0');
        const todayDay = String(today.getDate()).padStart(2, '0');
        const todayStr = `${todayYear}-${todayMonth}-${todayDay}`;

        const appointmentYear = dateObj.getFullYear();
        const appointmentMonth = String(dateObj.getMonth() + 1).padStart(2, '0');
        const appointmentDay = String(dateObj.getDate()).padStart(2, '0');
        const appointmentDateStr = `${appointmentYear}-${appointmentMonth}-${appointmentDay}`;

        console.log('🔍 DEBUG: Today\'s date (YYYY-MM-DD):', todayStr);
        console.log('🔍 DEBUG: Appointment date (YYYY-MM-DD):', appointmentDateStr);
        console.log('🔍 DEBUG: Is appointment today?', todayStr === appointmentDateStr);

      } catch (error) {
        console.error('🔍 DEBUG: Error parsing date:', error);
      }
    }

    console.log('🔍 DEBUG: === END APPOINTMENT DATE DEBUG ===');
  }

  // Debug method to check available slots for a doctor
  debugDoctorSlots(doctorId: string, date: string): void {
    console.log('🔍 DEBUG: DebugDoctorSlots called with doctorId:', doctorId, 'date:', date);
    console.log('🔍 DEBUG: Date type:', typeof date);
    console.log('🔍 DEBUG: Selected appointment object:', this.selectedAppointmentForChange);

    // Enhanced date formatting logic with timezone-safe conversion
    let formattedDate = date;
    if (date) {
      if (typeof date === 'string') {
        if (date.includes('T')) {
          // Use timezone-safe conversion to avoid date shift
          const dateObj = new Date(date);
          const year = dateObj.getFullYear();
          const month = String(dateObj.getMonth() + 1).padStart(2, '0');
          const day = String(dateObj.getDate()).padStart(2, '0');
          formattedDate = `${year}-${month}-${day}`;
          console.log('🔍 DEBUG: Converted from ISO format to:', formattedDate);
        } else if (date.includes('/')) {
          const dateObj = new Date(date);
          const year = dateObj.getFullYear();
          const month = String(dateObj.getMonth() + 1).padStart(2, '0');
          const day = String(dateObj.getDate()).padStart(2, '0');
          formattedDate = `${year}-${month}-${day}`;
          console.log('🔍 DEBUG: Converted from MM/DD/YYYY format to:', formattedDate);
        } else if (date.match(/^\d{4}-\d{2}-\d{2}$/)) {
          console.log('🔍 DEBUG: Already in YYYY-MM-DD format:', formattedDate);
        } else {
          const dateObj = new Date(date);
          if (!isNaN(dateObj.getTime())) {
            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            formattedDate = `${year}-${month}-${day}`;
            console.log('🔍 DEBUG: Converted from other format to:', formattedDate);
          } else {
            console.error('🔍 DEBUG: Could not parse date:', date);
            return;
          }
        }
      } else {
        console.error('🔍 DEBUG: Unexpected date type:', typeof date);
        return;
      }
    } else {
      console.error('🔍 DEBUG: No date provided');
      return;
    }

    console.log('🔍 DEBUG: Final formatted date for API call:', formattedDate);

    this.appointmentService.getAvailableSlotsForReassignment(doctorId, formattedDate).subscribe({
      next: (slots) => {
        console.log('🔍 DEBUG: API response - Found slots:', slots);
        console.log('🔍 DEBUG: API response - Slots count:', slots.length);
        if (slots.length > 0) {
          console.log('🔍 DEBUG: API response - First slot:', slots[0]);
        }
      },
      error: (error) => {
        console.error('🔍 DEBUG: API error:', error);
        console.error('🔍 DEBUG: Error details:', error.error);
      }
    });
  }
}
