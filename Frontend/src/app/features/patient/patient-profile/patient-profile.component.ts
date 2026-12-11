import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { PatientProfileService, PatientProfile } from '../../../core/services/patient-profile.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-patient-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './patient-profile.component.html',
  styleUrls: ['./patient-profile.component.css']
})
export class PatientProfileComponent implements OnInit {
  profileForm: FormGroup;
  loading = false;
  errorMessage = '';
  successMessage = '';
  currentUser: any = null;

  // New properties for enhanced profile functionality
  isEditMode = false;
  profileData: PatientProfile | any = null;
  profileCompletionPercentage = 0;
  profileImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  imagePreviewUrl: string | null = null;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private patientProfileService: PatientProfileService,
    private authService: AuthService
  ) {
    this.profileForm = this.createForm();
  }

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadPatientProfile();
    this.loadProfileImage();
  }

  loadProfileImage(): void {
    if (!this.currentUser?.id) return;
    this.patientProfileService.getProfileImage(this.currentUser.id).subscribe({
      next: (blob) => {
        this.profileImageUrl = URL.createObjectURL(blob);
      },
      error: () => {
        this.profileImageUrl = null;
      }
    });
  }

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedImageFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreviewUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  private checkIfNewProfile(): void {
    // If no profile exists, start in edit mode
    if (!this.profileData) {
      this.isEditMode = true;
    }
  }

  private createForm(): FormGroup {
    return this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: [{value: '', disabled: true}, [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\+?[1-9]\d{1,14}$/)]],
      dateOfBirth: ['', Validators.required],
      gender: ['', Validators.required],
      bloodType: [''],
      address: ['', [Validators.required, Validators.minLength(10)]],
      city: ['', Validators.required],
      state: ['', Validators.required],
      zipCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]], // 6 digits only
      country: ['', Validators.required],
      emergencyContactName: ['', Validators.required],
      emergencyContactPhone: ['', [Validators.required, Validators.pattern(/^\+?[1-9]\d{1,14}$/)]],
      emergencyContactRelation: ['', Validators.required],
      allergies: [''],
      currentMedications: [''],
      medicalHistory: [''],
      chronicConditions: [''],
      previousSurgeries: [''],
      familyMedicalHistory: [''],
      primaryCarePhysician: [''],
      preferredLanguage: ['English'],
      occupation: [''],
      smokingStatus: [''],
      alcoholConsumption: [''],
      exerciseFrequency: ['']
    });
  }

  private loadCurrentUser(): void {
    const user = localStorage.getItem('currentUser');
    if (user) {
      this.currentUser = JSON.parse(user);
    }
  }

  private normalizeProfileData(profile: any): any {
    return {
      ...profile,
      fullName: profile.fullName || profile.full_name || profile.name || '',
      phone: profile.phone || profile.contact_number || '',
      emergencyContactName: profile.emergencyContactName || profile.emergencyContact || '',
      emergencyContactPhone: profile.emergencyContactPhone || profile.emergencyPhone || '',
      emergencyContactRelation: profile.emergencyContactRelation || profile.emergencyRelation || '',
      // Add more fields as needed for your view mode
    };
  }

  private loadPatientProfile(): void {
    if (!this.currentUser?.id) return;

    this.patientProfileService.getPatientProfile(this.currentUser.id).subscribe({
      next: (profile) => {
        if (profile) {
          this.profileData = this.normalizeProfileData(profile);
          this.populateForm(this.profileData);
          this.calculateProfileCompletion();
          // Only enter edit mode if there is no profile data
          if (!this.profileData || Object.keys(this.profileData).length === 0) {
            this.isEditMode = true;
          } else {
            this.isEditMode = false;
          }
        } else {
          // No profile exists, check if currentUser has profile data
          if (this.currentUser) {
            this.profileData = this.normalizeProfileData(this.currentUser);
            this.populateForm(this.profileData);
            this.calculateProfileCompletion();
          }
          // Start in edit mode since no complete profile exists
          this.isEditMode = true;
        }
      },
      error: (error) => {
        console.error('Error loading patient profile:', error);
        // If profile doesn't exist, use currentUser data if available
        if (this.currentUser) {
          this.profileData = this.normalizeProfileData(this.currentUser);
          this.populateForm(this.profileData);
          this.calculateProfileCompletion();
        }
        // Start in edit mode
        this.isEditMode = true;
      }
    });
  }

  private populateForm(profile: any): void {
    // Format date for HTML date input (yyyy-MM-dd)
    let formattedDate = '';
    if (profile.dateOfBirth) {
      try {
        const date = new Date(profile.dateOfBirth);
        if (!isNaN(date.getTime())) {
          formattedDate = date.toISOString().split('T')[0]; // Format as yyyy-MM-dd
        }
      } catch (error) {
        console.error('Error formatting date:', error);
      }
    }

    // Handle both old and new field name formats
    this.profileForm.patchValue({
      fullName: profile.fullName || profile.full_name || profile.name || '',
      email: profile.email || '',
      phone: profile.phone || profile.contact_number || '',
      dateOfBirth: formattedDate,
      gender: profile.gender || '',
      bloodType: profile.bloodType || '',
      address: profile.address || '',
      city: profile.city || '',
      state: profile.state || '',
      zipCode: profile.zipCode || '',
      country: profile.country || '',
      emergencyContactName: profile.emergencyContactName || profile.emergencyContact || '',
      emergencyContactPhone: profile.emergencyContactPhone || profile.emergencyPhone || '',
      emergencyContactRelation: profile.emergencyContactRelation || profile.emergencyRelation || '',
      allergies: profile.allergies || '',
      currentMedications: profile.currentMedications || profile.medications || '',
      medicalHistory: profile.medicalHistory || '',
      chronicConditions: profile.chronicConditions || '',
      previousSurgeries: profile.previousSurgeries || '',
      familyMedicalHistory: profile.familyMedicalHistory || '',
      primaryCarePhysician: profile.primaryCarePhysician || '',
      preferredLanguage: profile.preferredLanguage || 'English',
      occupation: profile.occupation || '',
      smokingStatus: profile.smokingStatus || '',
      alcoholConsumption: profile.alcoholConsumption || '',
      exerciseFrequency: profile.exerciseFrequency || ''
    });
  }

  // Profile completion calculation - use service's calculation method
  private calculateProfileCompletion(): void {
    if (!this.profileData) {
      this.profileCompletionPercentage = 0;
      return;
    }

    // Use the service's calculation method for consistency
    this.profileCompletionPercentage = this.patientProfileService.calculateCompletionPercentage(this.profileData);
  }

  // Edit mode methods
  enterEditMode(): void {
    this.isEditMode = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelEdit(): void {
    this.isEditMode = false;
    this.errorMessage = '';
    this.successMessage = '';

    // Reset form to original values
    if (this.profileData) {
      this.populateForm(this.profileData);
    }
  }



  private markAllFieldsAsTouched(): void {
    Object.keys(this.profileForm.controls).forEach(key => {
      this.profileForm.get(key)?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.profileForm.get(fieldName);
    if (field?.touched && field?.errors) {
      if (field.errors['required']) return `${fieldName} is required`;
      if (field.errors['email']) return 'Please enter a valid email';
      if (field.errors['pattern']) {
        if (fieldName === 'zipCode') return 'ZIP code must be exactly 6 digits';
        return 'Please enter a valid phone number';
      }
      if (field.errors['minlength']) return `${fieldName} must be at least ${field.errors['minlength'].requiredLength} characters`;
    }
    return '';
  }

  // Get completion color based on percentage
  getCompletionColor(percentage: number): string {
    if (percentage < 50) return 'text-red-600';
    if (percentage < 80) return 'text-yellow-600';
    return 'text-green-600';
  }

  // Get completion background color
  getCompletionBgColor(percentage: number): string {
    if (percentage < 50) return 'bg-red-100';
    if (percentage < 80) return 'bg-yellow-100';
    return 'bg-green-100';
  }

  goBack(): void {
    this.router.navigate(['/patient/dashboard']);
  }

  // Check if profile is 100% complete
  isProfileComplete(): boolean {
    return this.profileCompletionPercentage === 100;
  }

  // Example: Call this before navigating to Find Doctor, Appointment, etc.
  handleProtectedNavigation(targetRoute: string[]): void {
    if (!this.isProfileComplete()) {
      alert('Please complete your profile 100% to access this feature.');
      return;
    }
    this.router.navigate(targetRoute);
  }

  // ✅ Fixed validatePhone method
  validatePhone(phone: string): Observable<boolean> {
    if (!phone) return of(false);

    const token = this.authService.getToken();
    if (!token) {
      this.errorMessage = 'You are not logged in. Please log in again.';
      // Optionally redirect to login
      return of(false);
    }

    const headers = { 'Authorization': `Bearer ${token}` };

    return this.http.post<any>(
      'http://localhost:3000/api/validate/phone',
      { phone, userId: this.currentUser?.id },
      { headers }
    ).pipe(
      map(response => {
        console.log('📱 Phone validation response:', response);
        return response.available; // Ensure backend returns { available: boolean }
      }),
      catchError(error => {
        console.error('Phone validation error:', error);
        return of(false); // Return false on error
      })
    );
  }

  // ✅ Fixed validateEmail method
  validateEmail(email: string): Observable<boolean> {
    if (!email) return of(false);

    const token = this.authService.getToken();
    if (!token) {
      this.errorMessage = 'You are not logged in. Please log in again.';
      return of(false);
    }

    return this.http.post<any>(
      'http://localhost:3000/api/validate/email',
      {
        email,
        userId: this.currentUser?.id
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    ).pipe(
      map(response => response.available),
      catchError(() => of(false))
    );
  }

  // ✅ Fixed onSubmit method
  async onSubmit(): Promise<void> {
    if (this.profileForm.invalid) {
      this.markAllFieldsAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      // Skip phone validation if phone hasn't changed
      if (this.profileForm.value.phone !== this.profileData?.phone) {
        const isPhoneValid = await firstValueFrom(
          this.validatePhone(this.profileForm.value.phone)
        );

        if (!isPhoneValid) {
          this.errorMessage = 'This phone number is already in use.';
          this.loading = false;
          return;
        }
      }

      // Prepare profile data with correct field names for backend, always sending all fields
      const profileData = {
        name: this.profileForm.value.fullName || this.profileData?.full_name || this.profileData?.fullName || '', // for users table
        full_name: this.profileForm.value.fullName || this.profileData?.full_name || this.profileData?.fullName || '', // for patient table
        phone: this.profileForm.value.phone || this.profileData?.contact_number || this.profileData?.phone || '', // for display
        contact_number: this.profileForm.value.phone || this.profileData?.contact_number || this.profileData?.phone || '', // for patient table
        email: this.profileForm.value.email || this.profileData?.email || '',
        dateOfBirth: this.profileForm.value.dateOfBirth || this.profileData?.dateOfBirth || '',
        gender: this.profileForm.value.gender || this.profileData?.gender || '',
        bloodType: this.profileForm.value.bloodType || this.profileData?.bloodType || '',
        address: this.profileForm.value.address || this.profileData?.address || '',
        city: this.profileForm.value.city || this.profileData?.city || '',
        state: this.profileForm.value.state || this.profileData?.state || '',
        zipCode: this.profileForm.value.zipCode || this.profileData?.zipCode || '',
        country: this.profileForm.value.country || this.profileData?.country || '',
        emergencyContact: this.profileForm.value.emergencyContactName || this.profileData?.emergencyContact || this.profileData?.emergencyContactName || '',
        emergencyPhone: this.profileForm.value.emergencyContactPhone || this.profileData?.emergencyPhone || this.profileData?.emergencyContactPhone || '',
        emergencyRelation: this.profileForm.value.emergencyContactRelation || this.profileData?.emergencyRelation || this.profileData?.emergencyContactRelation || '',
        allergies: this.profileForm.value.allergies || this.profileData?.allergies || '',
        currentMedications: this.profileForm.value.currentMedications || this.profileData?.currentMedications || '',
        medicalHistory: this.profileForm.value.medicalHistory || this.profileData?.medicalHistory || '',
        chronicConditions: this.profileForm.value.chronicConditions || this.profileData?.chronicConditions || '',
        previousSurgeries: this.profileForm.value.previousSurgeries || this.profileData?.previousSurgeries || '',
        familyMedicalHistory: this.profileForm.value.familyMedicalHistory || this.profileData?.familyMedicalHistory || '',
        primaryCarePhysician: this.profileForm.value.primaryCarePhysician || this.profileData?.primaryCarePhysician || '',
        preferredLanguage: this.profileForm.value.preferredLanguage || this.profileData?.preferredLanguage || '',
        occupation: this.profileForm.value.occupation || this.profileData?.occupation || '',
        smokingStatus: this.profileForm.value.smokingStatus || this.profileData?.smokingStatus || '',
        alcoholConsumption: this.profileForm.value.alcoholConsumption || this.profileData?.alcoholConsumption || '',
        exerciseFrequency: this.profileForm.value.exerciseFrequency || this.profileData?.exerciseFrequency || '',
        profileCompleted: true
      };

      // Save profile
      this.patientProfileService.savePatientProfile(profileData).subscribe({
        next: (savedProfile) => {
          // If image selected, upload it
          if (this.selectedImageFile && this.currentUser?.id) {
            this.patientProfileService.uploadProfileImage(this.currentUser.id, this.selectedImageFile).subscribe({
              next: () => {
                this.loadProfileImage();
                this.finalizeProfileSave(savedProfile);
              },
              error: (err) => {
                this.errorMessage = 'Profile saved, but failed to upload image.';
                this.finalizeProfileSave(savedProfile);
              }
            });
          } else {
            this.loadProfileImage();
            this.finalizeProfileSave(savedProfile);
          }
        },
        error: (error) => {
          console.error('Profile save error:', error);
          this.errorMessage = 'Failed to save profile. Please try again.';
          this.loading = false;
        }
      });

    } catch (error) {
      console.error('Validation error:', error);
      this.errorMessage = 'An error occurred during validation.';
      this.loading = false;
    }
  }

  finalizeProfileSave(savedProfile: any): void {
    this.patientProfileService.getPatientProfile(this.currentUser.id).subscribe({
      next: (profile) => {
        this.profileData = this.normalizeProfileData(profile);
        this.populateForm(this.profileData);
        this.calculateProfileCompletion();
        this.isEditMode = false;
        this.successMessage = 'Profile updated successfully!';
        this.loading = false;
        this.selectedImageFile = null;
        this.imagePreviewUrl = null;
      },
      error: (error) => {
        this.profileData = savedProfile;
        this.calculateProfileCompletion();
        this.isEditMode = false;
        this.successMessage = 'Profile updated successfully!';
        this.loading = false;
        this.selectedImageFile = null;
        this.imagePreviewUrl = null;
      }
    });
  }
}
