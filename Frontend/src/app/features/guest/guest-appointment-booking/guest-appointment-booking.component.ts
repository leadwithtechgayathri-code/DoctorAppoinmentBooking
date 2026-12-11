import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DoctorService } from '../../../core/services/doctor.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { GuestNavbarComponent } from '../../../shared/guest-navbar/guest-navbar.component';

@Component({
  selector: 'app-guest-appointment-booking',
  standalone: true,
  imports: [CommonModule, FormsModule, GuestNavbarComponent],
  templateUrl: './guest-appointment-booking.component.html',
  styleUrls: ['./guest-appointment-booking.component.css']
})
export class GuestAppointmentBookingComponent implements OnInit {
  doctorId: string = '';
  selectedDate: string = '';
  selectedSlot: any = null;
  doctor: any = null;
  availableSlots: any[] = [];
  
  isLoading = false;
  isSlotsLoading = false;
  errorMessage = '';
  
  // Date constraints
  minDate = '';
  maxDate = '';
  
  // Booking form
  bookingForm = {
    patientName: '',
    email: '',
    phone: '',
    purpose: '',
    notes: ''
  };

  constructor(
    private doctorService: DoctorService,
    private appointmentService: AppointmentService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.setDateConstraints();
  }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.doctorId = params['doctorId'];
      if (this.doctorId) {
        this.loadDoctor();
      }
    });
    
    this.route.queryParams.subscribe(params => {
      this.selectedDate = params['date'] || this.minDate;
      this.selectedSlot = params['slot'] ? JSON.parse(params['slot']) : null;
      if (this.doctorId && this.selectedDate) {
        this.loadDoctorSlots();
      }
    });
  }

  setDateConstraints(): void {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
    
    const maxDate = new Date();
    maxDate.setDate(today.getDate() + 30);
    this.maxDate = maxDate.toISOString().split('T')[0];
    
    if (!this.selectedDate) {
      this.selectedDate = this.minDate;
    }
  }

  loadDoctor(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    this.doctorService.getDoctorById(this.doctorId).subscribe({
      next: (response: any) => {
        this.doctor = response.data || response;
        this.isLoading = false;
        
        // Debug: Log doctor data to see image field
        console.log('Doctor data loaded:', this.doctor);
        console.log('Doctor avatar field:', this.doctor?.avatar);
      },
      error: (error: any) => {
        console.error('Error loading doctor:', error);
        this.errorMessage = 'Failed to load doctor information.';
        this.isLoading = false;
      }
    });
  }

  loadDoctorSlots(): void {
    if (!this.doctorId || !this.selectedDate) return;
    
    this.isSlotsLoading = true;
    
    this.appointmentService.getDoctorSlotsByDate(this.doctorId, this.selectedDate).subscribe({
      next: (response: any) => {
        this.availableSlots = response.data || response || [];
        this.isSlotsLoading = false;
      },
      error: (error: any) => {
        console.error('Error loading slots:', error);
        this.availableSlots = [];
        this.isSlotsLoading = false;
      }
    });
  }

  onDateChange(): void {
    this.selectedSlot = null;
    this.loadDoctorSlots();
  }

  selectSlot(slot: any): void {
    this.selectedSlot = slot;
  }

  formatTime(time: string): string {
    if (!time) return '';
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  getSlotAvailabilityText(slot: any): string {
    if (slot.isFullyBooked) {
      return 'Fully Booked';
    }
    const available = slot.maxPatients - slot.bookedCount;
    return `${available} spots available`;
  }

  navigateToSignIn(): void {
    // Store booking data in session storage for after login
    const bookingData = {
      doctorId: this.doctorId,
      selectedDate: this.selectedDate,
      selectedSlot: this.selectedSlot,
      bookingForm: this.bookingForm
    };
    sessionStorage.setItem('pendingBooking', JSON.stringify(bookingData));
    
    this.router.navigate(['/login']);
  }

  navigateToRegister(): void {
    // Store booking data in session storage for after registration
    const bookingData = {
      doctorId: this.doctorId,
      selectedDate: this.selectedDate,
      selectedSlot: this.selectedSlot,
      bookingForm: this.bookingForm
    };
    sessionStorage.setItem('pendingBooking', JSON.stringify(bookingData));
    
    this.router.navigate(['/register']);
  }

  goBackToDoctorSearch(): void {
    this.router.navigate(['/find-doctor']);
  }

  // Handle image loading errors
  onImageError(event: any): void {
    event.target.style.display = 'none';
    const parent = event.target.parentElement;
    if (parent) {
      const icon = parent.querySelector('i');
      if (icon) {
        icon.style.display = 'block';
      }
    }
  }

  // Get doctor image with fallback
  getDoctorImage(doctor: any): string {
    if (doctor.avatar) {
      return doctor.avatar;
    }
    return '';
  }
} 