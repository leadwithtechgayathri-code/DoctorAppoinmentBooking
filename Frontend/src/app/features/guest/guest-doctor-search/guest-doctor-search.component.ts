import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DoctorService } from '../../../core/services/doctor.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { GuestNavbarComponent } from '../../../shared/guest-navbar/guest-navbar.component';
import { DEPARTMENTS } from '../../../core/constants/departments';

@Component({
  selector: 'app-guest-doctor-search',
  standalone: true,
  imports: [CommonModule, FormsModule, GuestNavbarComponent],
  templateUrl: './guest-doctor-search.component.html',
  styleUrls: ['./guest-doctor-search.component.css']
})
export class GuestDoctorSearchComponent implements OnInit {
  doctors: any[] = [];
  filteredDoctors: any[] = [];
  isLoading = false;
  isDoctorSlotsLoading = false;
  errorMessage = '';
  
  // Search and filter properties
  searchQuery = '';
  selectedDate = '';
  selectedCategory = '';
  selectedGender = '';
  selectedLanguage = '';
  showAllDoctors = false;
  
  // Date constraints
  minDate = '';
  maxDate = '';
  
  // Categories
  categories = DEPARTMENTS.map(name => ({ name }));
  
  // Doctor slots tracking
  doctorSlots: { [key: string]: any[] } = {};
  visibleSlots: { [key: string]: boolean } = {};
  loadingSlots: { [key: string]: boolean } = {};
  
  // Modal states
  showDoctorProfile = false;
  selectedDoctor: any = null;

  constructor(
    private doctorService: DoctorService,
    private appointmentService: AppointmentService,
    private router: Router
  ) {
    this.setDateConstraints();
  }

  ngOnInit(): void {
    this.loadAvailableDoctors();
  }

  setDateConstraints(): void {
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
    
    const maxDate = new Date();
    maxDate.setDate(today.getDate() + 30); // Allow booking up to 30 days in advance
    this.maxDate = maxDate.toISOString().split('T')[0];
    
    this.selectedDate = this.minDate;
  }

  loadAvailableDoctors(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    // Use the public endpoint for guest access
    this.doctorService.getAllDoctors().subscribe({
      next: (response: any) => {
        let doctors = response.data || response || [];
        
        // Apply filters locally since we're using the public endpoint
        doctors = this.applyLocalFilters(doctors);
        
        this.doctors = doctors;
        this.filteredDoctors = [...this.doctors];
        this.isLoading = false;
        console.log(`Loaded ${this.doctors.length} doctors with filters`);
        
        // Debug: Log first doctor to see image data
        if (this.doctors.length > 0) {
          console.log('First doctor data:', this.doctors[0]);
          console.log('Doctor avatar field:', this.doctors[0].avatar);
        }
      },
      error: (error: any) => {
        console.error('Error loading available doctors:', error);
        this.errorMessage = 'Failed to load doctors. Please try again.';
        this.isLoading = false;
      }
    });
  }

  private applyLocalFilters(doctors: any[]): any[] {
    let filtered = [...doctors];

    // Filter by department/category
    if (this.selectedCategory && this.selectedCategory !== '') {
      filtered = filtered.filter(doctor => 
        doctor.department?.toLowerCase() === this.selectedCategory.toLowerCase() ||
        doctor.specialization?.toLowerCase() === this.selectedCategory.toLowerCase()
      );
    }

    // Filter by gender
    if (this.selectedGender && this.selectedGender !== '') {
      filtered = filtered.filter(doctor => 
        doctor.gender?.toLowerCase() === this.selectedGender.toLowerCase()
      );
    }

    // Filter by language
    if (this.selectedLanguage && this.selectedLanguage !== '') {
      filtered = filtered.filter(doctor => {
        const languages = Array.isArray(doctor.languages) 
          ? doctor.languages 
          : (typeof doctor.languages === 'string' 
              ? doctor.languages.split(',').map((lang: string) => lang.trim())
              : ['English']);
        return languages.some((lang: string) => 
          lang.toLowerCase().includes(this.selectedLanguage.toLowerCase())
        );
      });
    }

    // Filter by search query
    if (this.searchQuery && this.searchQuery !== '') {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(doctor => 
        doctor.name?.toLowerCase().includes(query) ||
        doctor.department?.toLowerCase().includes(query) ||
        doctor.specialization?.toLowerCase().includes(query) ||
        doctor.qualification?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }

  onSearch(): void {
    this.loadAvailableDoctors();
  }

  onDateChange(): void {
    this.loadAvailableDoctors();
  }

  onFilterChange(): void {
    this.loadAvailableDoctors();
  }

  applyFilters(): void {
    this.loadAvailableDoctors();
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedCategory = '';
    this.selectedGender = '';
    this.selectedLanguage = '';
    this.selectedDate = this.minDate;
    this.showAllDoctors = false;
    this.loadAvailableDoctors();
  }

  loadAllDoctorSlots(): void {
    this.isDoctorSlotsLoading = true;
    this.filteredDoctors.forEach(doctor => {
      this.loadDoctorSlots(doctor);
    });
  }

  loadDoctorSlots(doctor: any): void {
    if (!this.selectedDate) return;
    
    this.loadingSlots[doctor.id] = true;
    
    this.appointmentService.getDoctorSlotsByDate(doctor.id, this.selectedDate).subscribe({
      next: (response: any) => {
        this.doctorSlots[doctor.id] = response.data || response || [];   
        this.loadingSlots[doctor.id] = false;
      },
      error: (error: any) => {
        console.error(`Error loading slots for doctor ${doctor.id}:`, error);
        this.doctorSlots[doctor.id] = [];
        this.loadingSlots[doctor.id] = false;
      }
    });
  }

  toggleDoctorSlots(doctor: any): void {
    this.visibleSlots[doctor.id] = !this.visibleSlots[doctor.id];
    
    if (this.visibleSlots[doctor.id] && !this.doctorSlots[doctor.id]) {
      this.loadDoctorSlots(doctor);
    }
  }

  areSlotsVisible(doctorId: string): boolean {
    return this.visibleSlots[doctorId] || false;
  }

  areSlotsLoading(doctorId: string): boolean {
    return this.loadingSlots[doctorId] || false;
  }

  getDoctorSlots(doctorId: string): any[] {
    return this.doctorSlots[doctorId] || [];
  }

  formatTime(time: string): string {
    if (!time) return '';
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  getRatingStars(rating: number): string[] {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push('fas fa-star');
    }
    
    if (hasHalfStar) {
      stars.push('fas fa-star-half-alt');
    }
    
    const emptyStars = 5 - stars.length;
    for (let i = 0; i < emptyStars; i++) {
      stars.push('far fa-star');
    }
    
    return stars;
  }

  formatLanguages(languages: any): string {
    if (!languages) return 'English';
    if (Array.isArray(languages)) {
      return languages.join(', ');
    }
    if (typeof languages === 'string') {
      return languages;
    }
    return 'English';
  }

  viewDoctorProfile(doctor: any): void {
    this.selectedDoctor = doctor;
    this.showDoctorProfile = true;
  }

  closeDoctorProfile(): void {
    this.showDoctorProfile = false;
    this.selectedDoctor = null;
  }

  onViewAll(): void {
    this.showAllDoctors = true;
    this.loadAvailableDoctors();
  }

  refreshData(): void {
    this.loadAvailableDoctors();
  }

  // Guest booking attempt - navigate to booking page
  bookSlot(doctor: any, slot: any): void {
    const queryParams = {
      date: this.selectedDate,
      slot: JSON.stringify(slot)
    };
    this.router.navigate(['/book-appointment', doctor.id], { queryParams });
  }

  navigateToSignIn(): void {
    this.router.navigate(['/login']);
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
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