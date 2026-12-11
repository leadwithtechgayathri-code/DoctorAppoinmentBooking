import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DoctorService } from '../../../core/services/doctor.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-complete-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './complete-booking.component.html',
  styleUrls: ['./complete-booking.component.css']
})
export class CompleteBookingComponent implements OnInit {
  doctorId: string = '';
  selectedDate: string = '';
  selectedSlot: any = null;
  doctor: any = null;
  
  isLoading = false;
  isBooking = false;
  errorMessage = '';
  successMessage = '';
  
  // Booking form
  bookingForm = {
    purpose: '',
    notes: '',
    insuranceProvider: '',
    patientIdNumber: ''
  };

  constructor(
    private doctorService: DoctorService,
    private appointmentService: AppointmentService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Check if user is authenticated
    if (!this.authService.currentUserValue) {
      this.router.navigate(['/login']);
      return;
    }

    this.route.queryParams.subscribe(params => {
      this.doctorId = params['doctorId'];
      this.selectedDate = params['date'];
      this.selectedSlot = params['slot'] ? JSON.parse(params['slot']) : null;
      
      // Pre-fill form data from query parameters or session storage
      this.bookingForm.purpose = params['purpose'] || '';
      this.bookingForm.notes = params['notes'] || '';
      
      // If not in query params, try to get from session storage
      if (!this.bookingForm.purpose || !this.bookingForm.notes) {
        const storedBookingData = sessionStorage.getItem('pendingBooking');
        if (storedBookingData) {
          try {
            const bookingData = JSON.parse(storedBookingData);
            if (bookingData.bookingForm) {
              this.bookingForm.purpose = this.bookingForm.purpose || bookingData.bookingForm.purpose || '';
              this.bookingForm.notes = this.bookingForm.notes || bookingData.bookingForm.notes || '';
            }
          } catch (error) {
            console.error('Error parsing stored booking data:', error);
          }
        }
      }
      
      if (this.doctorId) {
        this.loadDoctor();
      } else {
        this.errorMessage = 'Missing doctor information. Please try booking again.';
      }
    });
  }

  loadDoctor(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    this.doctorService.getDoctorById(this.doctorId).subscribe({
      next: (response: any) => {
        this.doctor = response.data || response;
        this.isLoading = false;
      },
      error: (error: any) => {
        console.error('Error loading doctor:', error);
        this.errorMessage = 'Failed to load doctor information.';
        this.isLoading = false;
      }
    });
  }

  formatTime(time: string): string {
    if (!time) return '';
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  completeBooking(): void {
    if (!this.bookingForm.purpose.trim()) {
      this.errorMessage = 'Please provide the purpose of your visit.';
      return;
    }

    this.isBooking = true;
    this.errorMessage = '';
    this.successMessage = '';

    const currentUser = this.authService.currentUserValue;
    if (!currentUser) {
      this.errorMessage = 'User not authenticated. Please login again.';
      this.isBooking = false;
      return;
    }

    const bookingRequest = {
      doctorId: this.doctorId,
      slotId: this.selectedSlot.id,
      patientId: currentUser.id.toString(),
      purpose: this.bookingForm.purpose.trim(),
      notes: this.bookingForm.notes.trim(),
      insuranceProvider: this.bookingForm.insuranceProvider || undefined,
      patientIdNumber: this.bookingForm.patientIdNumber || undefined
    };

    this.appointmentService.bookAppointment(bookingRequest).subscribe({
      next: (appointment: any) => {
        this.successMessage = 'Appointment booked successfully!';
        this.isBooking = false;
        
        // Redirect to dashboard after a short delay
        setTimeout(() => {
          this.router.navigate(['/user/dashboard']);
        }, 2000);
      },
      error: (error: any) => {
        let errorMessage = 'Failed to book appointment. ';
        if (typeof error === 'string') {
          errorMessage += error;
        } else if (error && error.error && error.error.message) {
          errorMessage += error.error.message;
        } else {
          errorMessage += 'Please try again or contact support.';
        }
        this.errorMessage = errorMessage;
        this.isBooking = false;
      }
    });
  }

  goToDashboard(): void {
    this.router.navigate(['/user/dashboard']);
  }

  goToDoctorSearch(): void {
    this.router.navigate(['/find-doctor']);
  }
} 