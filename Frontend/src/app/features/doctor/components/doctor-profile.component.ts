import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { DEPARTMENTS } from '../../../core/constants/departments';

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './doctor-profile.component.html',
  styleUrls: ['./doctor-profile.component.css']
})
export class DoctorProfileComponent implements OnInit {
  departments = DEPARTMENTS;
  profileForm!: FormGroup;
  editMode = false;
  profileCompletion = 0;
  doctor: any = null;
  loading = false;
  profileImageUrl: string | null = null;
  selectedFile: File | null = null;

  constructor(
    private fb: FormBuilder, 
    private authService: AuthService,
    private http: HttpClient
  ) {
    // Initialize form with default values to prevent undefined errors
    this.initForm();
  }

  ngOnInit(): void {
    this.loadDoctorProfile();
  }

  loadDoctorProfile(): void {
    this.loading = true;
    const user = this.authService.currentUserValue;
    if (user) {
      console.log('🔍 Loading profile for user:', user);
      console.log('👤 User ID:', user.id);
      console.log('👤 User email:', user.email);
      console.log('👤 User role:', user.role);
      
      // Try to get the doctor profile directly using the user ID
      this.authService.getDoctorDetails(user.id).subscribe({
        next: (profile) => {
          console.log('✅ Fetched doctor profile:', profile);
          this.doctor = profile;
          this.initForm();
          this.calculateCompletion();
          this.loadProfileImage();
          this.loading = false;
        },
        error: (error) => {
          console.error('❌ Error loading doctor profile directly:', error);
          console.log('🔄 Trying alternative approach...');
          
          // If direct call fails, try the two-step process
          this.authService.getDoctorId(user.id).subscribe({
            next: (doctorId) => {
              console.log('🔍 Got doctor ID:', doctorId);
              this.authService.getDoctorDetails(doctorId).subscribe({
                next: (profile) => {
                  console.log('✅ Fetched doctor profile via doctor ID:', profile);
                  this.doctor = profile;
                  this.initForm();
                  this.calculateCompletion();
                  this.loadProfileImage();
                  this.loading = false;
                },
                error: (error2) => {
                  console.error('❌ Error loading doctor profile via doctor ID:', error2);
                  this.loading = false;
                  // Initialize with empty data if profile loading fails
                  this.doctor = {};
                  this.initForm();
                }
              });
            },
            error: (error2) => {
              console.error('❌ Error getting doctor ID:', error2);
              this.loading = false;
              // Initialize with empty data if doctor ID loading fails
              this.doctor = {};
              this.initForm();
            }
          });
        }
      });
    } else {
      console.error('❌ No current user found');
      this.loading = false;
      this.doctor = {};
      this.initForm();
    }
  }

  initForm(): void {
    console.log('📝 Initializing form with doctor data:', this.doctor);
    
    // Log all available doctor fields for debugging
    if (this.doctor) {
      console.log('🔍 Available doctor fields:', Object.keys(this.doctor));
      console.log('🔍 Doctor data values:', {
        full_name: this.doctor.full_name,
        email: this.doctor.email,
        contact_number: this.doctor.contact_number,
        department: this.doctor.department,
        qualification: this.doctor.qualification,
        experience: this.doctor.experience,
        licence_key: this.doctor.licence_key,
        schedule: this.doctor.schedule,
        status: this.doctor.status,
        specialization: this.doctor.specialization,
        languages: this.doctor.languages,
        bio: this.doctor.bio,
        avatar: this.doctor.avatar ? 'Present' : 'Not present'
      });
    }
    
    this.profileForm = this.fb.group({
      avatar: [this.doctor?.avatar || '', []],
      full_name: [this.doctor?.full_name || '', [Validators.required]],
      email: [this.doctor?.email || '', []], // Remove disabled state from initialization
      contact_number: [this.doctor?.contact_number || '', [Validators.required, Validators.pattern(/^\+?[\d\s\-\(\)]+$/)]],
      department: [this.doctor?.department || '', [Validators.required]],
      qualification: [this.doctor?.qualification || '', [Validators.required]],
      experience: [this.doctor?.experience || '', [Validators.required, Validators.min(0)]],
      licence_key: [this.doctor?.licence_key || '', [Validators.required]],
      schedule: [this.doctor?.schedule || '', [Validators.required]],
      status: [this.doctor?.status || 'active', [Validators.required]],
      specialization: [this.doctor?.specialization || '', [Validators.required]],
      languages: [this.doctor?.languages || '', []],
      bio: [this.doctor?.bio || '', []],
      address: [this.doctor?.address || '', []],
      city: [this.doctor?.city || '', []],
      state: [this.doctor?.state || '', []],
      zipCode: [this.doctor?.zipCode || '', []],
      country: [this.doctor?.country || '', []]
    });

    // Disable email field after form initialization
    this.profileForm.get('email')?.disable();
    
    console.log('✅ Form initialized with values:', this.profileForm.value);
  }

  loadProfileImage(): void {
    if (this.doctor?.id) {
      console.log('🖼️ Loading profile image for doctor:', this.doctor.id);
      console.log('🔍 Doctor avatar data:', this.doctor.avatar ? 'Present' : 'Not present');
      
      // Check if avatar is stored as base64 in the database
      if (this.doctor.avatar && this.doctor.avatar.startsWith('data:image/')) {
        console.log('✅ Found base64 avatar in database (length:', this.doctor.avatar.length, ')');
        // Test the base64 image before setting it
        this.testBase64Image(this.doctor.avatar).then(isValid => {
          if (isValid) {
            this.profileImageUrl = this.doctor.avatar;
          } else {
            console.log('❌ Invalid base64 image, using default');
            this.profileImageUrl = null;
          }
        });
        return;
      }
      
      // If no base64 avatar, try to load from filesystem
      if (this.doctor.avatar && !this.doctor.avatar.startsWith('data:image/')) {
        console.log('🔄 Trying to load avatar from filesystem:', this.doctor.avatar);
        this.http.get(`http://localhost:3000/api/doctor/profile-image/${this.doctor.id}`, { responseType: 'blob' })
          .subscribe({
            next: (blob) => {
              console.log('✅ Successfully loaded avatar from filesystem');
              this.profileImageUrl = URL.createObjectURL(blob);
            },
            error: (error) => {
              console.log('❌ No profile image found in filesystem, using default');
              this.profileImageUrl = null;
            }
          });
      } else {
        console.log('❌ No avatar data found, using default');
        this.profileImageUrl = null;
      }
    } else {
      console.log('❌ No doctor ID available for image loading');
      this.profileImageUrl = null;
    }
  }

  private async testBase64Image(base64Data: string): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        console.log('✅ Base64 image is valid');
        resolve(true);
      };
      img.onerror = () => {
        console.log('❌ Base64 image is invalid');
        resolve(false);
      };
      img.src = base64Data;
      
      // Timeout after 5 seconds
      setTimeout(() => {
        console.log('⏰ Base64 image test timed out');
        resolve(false);
      }, 5000);
    });
  }

  onImageError(event: any): void {
    console.log('❌ Profile image failed to load, using default icon');
    this.profileImageUrl = null;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      // Preview the image
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.profileImageUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  enableEdit(): void {
    this.editMode = true;
    this.profileForm.enable();
    this.profileForm.get('email')?.disable(); // Keep email disabled
  }

  cancelEdit(): void {
    this.editMode = false;
    this.initForm();
    this.selectedFile = null;
    this.loadProfileImage(); // Reset to original image
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      alert('Please fill in all required fields correctly');
      return;
    }

    this.loading = true;
    const formData = new FormData();
    const formValue = this.profileForm.getRawValue();
    
    // Add form data
    Object.keys(formValue).forEach(key => {
      if (formValue[key] !== null && formValue[key] !== undefined) {
        formData.append(key, formValue[key]);
      }
    });

    // Add profile image if selected
    if (this.selectedFile) {
      formData.append('profileImage', this.selectedFile);
    }

    // Add doctor ID
    formData.append('doctorId', this.doctor.id);

    this.http.put(`http://localhost:3000/api/doctor/profile/${this.doctor.id}`, formData)
      .subscribe({
        next: (response: any) => {
          console.log('✅ Profile updated successfully:', response);
          this.doctor = { ...this.doctor, ...response };
          this.editMode = false;
          this.calculateCompletion();
          this.selectedFile = null;
          
          // Reload profile image if avatar was updated
          if (response.avatar) {
            this.loadProfileImage();
          }
          
          alert('Profile updated successfully!');
          this.loading = false;
        },
        error: (error) => {
          console.error('❌ Error updating profile:', error);
          alert('Failed to update profile. Please try again.');
          this.loading = false;
        }
      });
  }

  calculateCompletion(): void {
    const fields = [
      'full_name', 'contact_number', 'department', 'qualification', 
      'experience', 'licence_key', 'schedule', 'status', 'specialization'
    ];
    let filled = 0;
    const fieldStatus: { [key: string]: boolean } = {};
    
    fields.forEach(field => {
      const value = this.doctor && this.doctor[field];
      const isFilled = value && value.toString().trim() !== '';
      fieldStatus[field] = isFilled;
      if (isFilled) {
        filled++;
      }
    });
    
    this.profileCompletion = Math.round((filled / fields.length) * 100);
    
    console.log('📊 Profile completion calculated:', this.profileCompletion + '%');
    console.log('📊 Filled fields:', filled, 'Total fields:', fields.length);
    console.log('📊 Field status:', fieldStatus);
  }

  getProfileCompletionColor(): string {
    if (this.profileCompletion >= 80) return 'text-green-600';
    if (this.profileCompletion >= 60) return 'text-yellow-600';
    return 'text-red-600';
  }

  getProfileCompletionStatus(): string {
    if (this.profileCompletion >= 80) return 'Complete';
    if (this.profileCompletion >= 60) return 'Good';
    return 'Incomplete';
  }

  deleteProfile(): void {
    if (confirm('Are you sure you want to delete your profile? This action cannot be undone.')) {
      // TODO: Implement delete logic with API call
      alert('Profile deletion not implemented yet');
    }
  }
}
