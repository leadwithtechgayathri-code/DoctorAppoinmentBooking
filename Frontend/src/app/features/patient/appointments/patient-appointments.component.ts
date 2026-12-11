import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AuthService } from '../../../core/services/auth.service';
import { Appointment, AppointmentStatus } from '../../../core/models/appointment.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-patient-appointments',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule
  ],
  templateUrl: './patient-appointments.component.html',
  styleUrls: ['./patient-appointments.component.css']
})
export class PatientAppointmentsComponent implements OnInit {
  appointments: Appointment[] = [];
  completedAppointments: Appointment[] = [];
  isLoading: boolean = false;
  AppointmentStatus = AppointmentStatus;
  activeTab: 'appointments' | 'medical-records' = 'appointments';

  // Reschedule modal and form state
  showRescheduleModal = false;
  rescheduleForm = {
    newDate: '',
    newSlot: '',
    reason: ''
  };
  availableSlotsForReschedule: any[] = [];
  selectedAppointment: any = null;
  isSubmittingReschedule = false;

  // Change date modal and form state
  showChangeDateModal = false;
  changeDateForm = {
    newDate: '',
    newTime: '',
    reason: ''
  };
  availableSlotsForChangeDate: any[] = [];
  selectedAppointmentForChange: any = null;
  isSubmittingChangeDate = false;

  constructor(
    private appointmentService: AppointmentService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.isLoading = true;
    const currentUser = this.authService.currentUserValue;

    if (currentUser) {
      this.appointmentService.getPatientAppointments(currentUser.id).subscribe({
        next: (appointments: Appointment[]) => {
          // Process rescheduled appointments
          this.appointments = appointments.map(appointment => {
            if (appointment.rescheduleStatus === 'SUCCESSFUL' && appointment.newAppointmentDate) {
              return {
                ...appointment,
                appointmentDate: appointment.newAppointmentDate,
                appointmentTime: appointment.newAppointmentTime || appointment.appointmentTime
              };
            }
            return appointment;
          }).sort((a: Appointment, b: Appointment) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          
          // Filter completed appointments for medical records
          this.completedAppointments = this.appointments.filter(appointment => 
            appointment.status === AppointmentStatus.COMPLETED
          ).sort((a: Appointment, b: Appointment) =>
            new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()
          );
          
          this.isLoading = false;
        },
        error: (error: any) => {
          console.error('Error loading appointments:', error);
          this.isLoading = false;
        }
      });
    }
  }

  cancelAppointment(appointmentId: string): void {
    console.log('Attempting to cancel appointment. ID:', appointmentId);
    const currentUser = this.authService.currentUserValue;
    console.log('Current user:', currentUser);
    console.log('Current appointments:', this.appointments.map(a => a.id));
    if (confirm('Are you sure you want to cancel this appointment?')) {
      this.appointmentService.cancelAppointment(appointmentId).subscribe({
        next: (res: any) => {
          this.loadAppointments();
          this.appointmentService.forceRefreshSlots();
          alert(res && res.message ? res.message : 'Appointment cancelled successfully');
        },
        error: (error: any) => {
          console.error('Error cancelling appointment:', error);
          alert(error && error.error && error.error.message ? error.error.message : 'Failed to cancel appointment');
        }
      });
    }
  }

  // Navigate to doctor search for new appointment
  navigateToBooking(): void {
    this.router.navigate(['/user/doctor-search']);
  }

  // Navigate to doctor search with pre-selected doctor
  rebookAppointment(appointment: Appointment): void {
    // Same logic as bookWithSameDoctor, but renamed for clarity
    this.router.navigate(['/user/doctor-search'], {
      queryParams: { doctorId: appointment.doctorId, reappointment: true }
    });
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
    if (!time) return 'Not specified';
    try {
      return new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      console.error('Error formatting time:', e);
      return time; // Return the raw time if formatting fails
    }
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  canCancelAppointment(appointment: Appointment): boolean {
    return appointment.status === AppointmentStatus.PENDING ||
           appointment.status === AppointmentStatus.CONFIRMED;
  }

  openChangeDateModal(appointment: any): void {
    // Check if appointment can be rescheduled
    if (appointment.rescheduleStatus === 'REQUESTED') {
      alert('A reschedule request is already pending for this appointment.');
      return;
    }
    
    if (appointment.rescheduleStatus === 'SUCCESSFUL' || appointment.rescheduleStatus === 'REJECTED') {
      alert('This appointment has already been processed for rescheduling.');
      return;
    }

    this.selectedAppointmentForChange = appointment;
    this.showChangeDateModal = true;
    this.changeDateForm = { newDate: '', newTime: '', reason: '' };
    this.availableSlotsForChangeDate = [];
  }

  closeChangeDateModal(): void {
    this.showChangeDateModal = false;
    this.selectedAppointmentForChange = null;
    this.isSubmittingChangeDate = false;
  }

  onChangeDateDateChange(): void {
    if (!this.selectedAppointmentForChange || !this.changeDateForm.newDate) {
      this.availableSlotsForChangeDate = [];
      return;
    }

    console.log('Debug - Loading slots for doctor:', this.selectedAppointmentForChange.doctorId, 'date:', this.changeDateForm.newDate);

    // Load available slots for the selected doctor and new date
    this.appointmentService.getAvailableSlots(
      this.selectedAppointmentForChange.doctorId, 
      this.changeDateForm.newDate
    ).subscribe({
      next: (availability) => {
        console.log('Debug - Received availability:', availability);
        this.availableSlotsForChangeDate = availability.slots;
        console.log('Debug - Available slots loaded:', this.availableSlotsForChangeDate);
        
        // If no slots are available, show a helpful message
        if (this.availableSlotsForChangeDate.length === 0) {
          console.log('No slots available for the selected date');
        }
      },
      error: (error) => {
        console.error('Error loading available slots:', error);
        this.availableSlotsForChangeDate = [];
        // Show user-friendly error message
        alert('Unable to load available slots. Please try a different date or contact support.');
      }
    });
  }

  submitChangeDate(): void {
    if (!this.selectedAppointmentForChange) {
      alert('No appointment selected.');
      return;
    }

    if (!this.changeDateForm.newDate || !this.changeDateForm.newTime) {
      alert('Please select a new date and time.');
      return;
    }

    this.isSubmittingChangeDate = true;

    const changeDateData = {
      newDate: this.changeDateForm.newDate,
      newTime: this.changeDateForm.newTime,
      reason: this.changeDateForm.reason.trim() || 'Patient request'
    };

    console.log('Debug - Change date data:', changeDateData);

    this.appointmentService.changeAppointmentDate(
      this.selectedAppointmentForChange.id, 
      changeDateData
    ).subscribe({
      next: (response) => {
        alert('Your appointment date has been changed successfully.');
        this.closeChangeDateModal();
        this.loadAppointments(); // Reload appointments to show updated information
      },
      error: (error) => {
        console.error('Error changing appointment date:', error);
        this.isSubmittingChangeDate = false;
        const errorMessage = error.error?.message || 'Failed to change appointment date. Please try again.';
        alert(errorMessage);
      }
    });
  }

  // Reschedule functionality
  openRescheduleModal(appointment: any): void {
    // Check if appointment can be rescheduled
    if (appointment.rescheduleStatus === 'REQUESTED') {
      alert('A reschedule request is already pending for this appointment.');
      return;
    }
    
    if (appointment.rescheduleStatus === 'SUCCESSFUL' || appointment.rescheduleStatus === 'REJECTED') {
      alert('This appointment has already been processed for rescheduling.');
      return;
    }

    this.selectedAppointment = appointment;
    this.showRescheduleModal = true;
    this.rescheduleForm = { newDate: '', newSlot: '', reason: '' };
    this.availableSlotsForReschedule = [];
  }

  closeRescheduleModal(): void {
    this.showRescheduleModal = false;
    this.selectedAppointment = null;
    this.isSubmittingReschedule = false;
  }

  onRescheduleDateChange(): void {
    if (!this.selectedAppointment || !this.rescheduleForm.newDate) {
      this.availableSlotsForReschedule = [];
      return;
    }

    console.log('Debug - Loading slots for doctor:', this.selectedAppointment.doctorId, 'date:', this.rescheduleForm.newDate);

    // Load available slots for the selected doctor and new date
    this.appointmentService.getAvailableSlots(
      this.selectedAppointment.doctorId, 
      this.rescheduleForm.newDate
    ).subscribe({
      next: (availability) => {
        console.log('Debug - Received availability:', availability);
        this.availableSlotsForReschedule = availability.slots;
        console.log('Debug - Available slots loaded:', this.availableSlotsForReschedule);
        
        // If no slots are available, show a helpful message
        if (this.availableSlotsForReschedule.length === 0) {
          console.log('No slots available for the selected date');
        }
      },
      error: (error) => {
        console.error('Error loading available slots:', error);
        this.availableSlotsForReschedule = [];
        // Show user-friendly error message
        alert('Unable to load available slots. Please try a different date or contact support.');
      }
    });
  }

  getSlotAvailabilityText(slot: any): string {
    const remaining = slot.maxPatients - slot.bookedCount;
    return `${remaining} slot${remaining !== 1 ? 's' : ''} available`;
  }

  submitRescheduleRequest(): void {
    if (!this.selectedAppointment) {
      alert('No appointment selected.');
      return;
    }

    if (!this.rescheduleForm.newDate || !this.rescheduleForm.newSlot || !this.rescheduleForm.reason.trim()) {
      alert('Please select a new date, slot, and provide a reason.');
      return;
    }

    console.log('Debug - Selected slot value:', this.rescheduleForm.newSlot);
    console.log('Debug - Available slots:', this.availableSlotsForReschedule);

    const selectedSlot = this.availableSlotsForReschedule.find(
      slot => slot.slotId === this.rescheduleForm.newSlot
    );

    console.log('Debug - Found selected slot:', selectedSlot);

    if (!selectedSlot) {
      alert('Please select a valid slot. The selected slot may no longer be available.');
      return;
    }

    this.isSubmittingReschedule = true;

    const rescheduleData = {
      newAppointmentDate: this.rescheduleForm.newDate,
      newAppointmentTime: selectedSlot.startTime,
      reason: this.rescheduleForm.reason.trim()
    };

    console.log('Debug - Reschedule data:', rescheduleData);

    this.appointmentService.requestAppointmentReschedule(
      this.selectedAppointment.id, 
      rescheduleData
    ).subscribe({
      next: (response) => {
        alert('Your reschedule request has been submitted successfully. You will be notified once it is reviewed.');
        this.closeRescheduleModal();
        this.loadAppointments(); // Reload appointments to show updated status
      },
      error: (error) => {
        console.error('Error submitting reschedule request:', error);
        const errorMessage = error?.error?.message || 'Failed to submit reschedule request. Please try again.';
        alert(errorMessage);
        this.isSubmittingReschedule = false;
      }
    });
  }

  // Check if doctor is unavailable for this appointment
  isDoctorUnavailable(appointment: Appointment): boolean {
    // Check if the appointment notes contain doctor unavailability information
    if (appointment.notes && appointment.notes.toLowerCase().includes('doctor unavailable')) {
      return true;
    }
    
    // Check if the appointment status indicates unavailability
    if (appointment.status === 'CANCELLED' && appointment.notes && 
        appointment.notes.toLowerCase().includes('doctor')) {
      return true;
    }
    
    return false;
  }

  // Request doctor reassignment
  requestDoctorReassignment(appointment: Appointment): void {
    if (confirm('Request admin to reassign this appointment to another doctor with the same specialization?')) {
      // This would typically send a notification to admin
      // For now, we'll show an alert
      alert('Your request for doctor reassignment has been sent to the admin. You will be notified once a new doctor is assigned.');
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

  // View medical record details
  viewMedicalRecord(appointmentId: string): void {
    const appointment = this.completedAppointments.find(apt => apt.id === appointmentId);
    if (appointment) {
      // Navigate to the dedicated medical records page with the specific appointment
      this.router.navigate(['/user/medical-records'], { 
        queryParams: { 
          appointmentId: appointmentId,
          highlight: 'true'
        }
      });
    }
  }

  // Get medical records summary statistics
  getMedicalRecordsStats(): { total: number, doctors: number, specializations: number } {
    const uniqueDoctors = new Set(this.completedAppointments.map(apt => apt.doctorId));
    const uniqueSpecializations = new Set(this.completedAppointments.map(apt => apt.doctorSpecialization));
    
    return {
      total: this.completedAppointments.length,
      doctors: uniqueDoctors.size,
      specializations: uniqueSpecializations.size
    };
  }

  // Book follow-up appointment with the same doctor
  bookFollowUp(appointment: Appointment): void {
    // Navigate to booking page with pre-filled doctor information
    const queryParams = new URLSearchParams({
      doctorId: appointment.doctorId,
      doctorName: appointment.doctorName,
      purpose: `Follow-up: ${appointment.purpose}`,
      followUp: 'true'
    });
    
    this.router.navigate(['/user/appointment-booking'], { 
      queryParams: { 
        doctorId: appointment.doctorId,
        doctorName: appointment.doctorName,
        purpose: `Follow-up: ${appointment.purpose}`,
        followUp: 'true'
      }
    });
  }

  // Navigate to medical records page
  navigateToMedicalRecords(): void {
    this.router.navigate(['/user/medical-records']);
  }
}
