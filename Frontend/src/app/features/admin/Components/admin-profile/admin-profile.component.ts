import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './admin-profile.component.html',
  styleUrls: ['./admin-profile.component.css']
})
export class AdminProfileComponent implements OnInit {
  profileForm: FormGroup;
  passwordForm: FormGroup;
  loading = false;
  errorMessage = '';
  successMessage = '';
  currentUser: any = null;

  // Profile image handling
  profileImageUrl: string | null = null;
  selectedImageFile: File | null = null;
  imagePreviewUrl: string | null = null;
  isUploadingImage = false;

  // Form states
  isEditMode = false;
  isChangingPassword = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private http: HttpClient,
    private authService: AuthService
  ) {
    this.profileForm = this.createProfileForm();
    this.passwordForm = this.createPasswordForm();
  }

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadAdminProfile();
  }

  private createProfileForm(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^[0-9+\-\s()]*$/)]],
      department: ['Administration']
    });
  }

  private createPasswordForm(): FormGroup {
    return this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  private passwordMatchValidator(group: FormGroup): { [key: string]: any } | null {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  private loadCurrentUser(): void {
    this.currentUser = this.authService.currentUserValue;
    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }
  }

  private loadAdminProfile(): void {
    this.loading = true;
    this.errorMessage = '';

    const headers = this.getAuthHeaders();
    this.http.get<any>(`http://localhost:3000/api/admin/profile`, { headers })
      .subscribe({
        next: (profile) => {
          this.loading = false;
          this.profileForm.patchValue({
            name: profile.name || this.currentUser.name,
            email: profile.email || this.currentUser.email,
            phone: profile.phone || '',
            department: profile.department || 'Administration'
          });

          // Load profile image
          if (profile.profileImage) {
            this.profileImageUrl = `data:image/jpeg;base64,${profile.profileImage}`;
          }

          console.log('✅ Admin profile loaded successfully');
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = 'Failed to load profile. Please try again.';
          console.error('❌ Error loading admin profile:', error);
        }
      });
  }

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  toggleEditMode(): void {
    this.isEditMode = !this.isEditMode;
    if (!this.isEditMode) {
      this.loadAdminProfile(); // Reset form
    }
  }

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.errorMessage = 'Please select a valid image file.';
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage = 'Image size should be less than 5MB.';
        return;
      }

      this.selectedImageFile = file;
      this.imagePreviewUrl = URL.createObjectURL(file);
      this.errorMessage = '';
    }
  }

  uploadProfileImage(): void {
    if (!this.selectedImageFile) {
      this.errorMessage = 'Please select an image to upload.';
      return;
    }

    this.isUploadingImage = true;
    this.errorMessage = '';

    const formData = new FormData();
    formData.append('profileImage', this.selectedImageFile);

    const token = this.authService.getAuthToken();
    const headers = new HttpHeaders({
      'Authorization': token ? `Bearer ${token}` : ''
    });

    this.http.post<any>(`http://localhost:3000/api/admin/profile/image`, formData, { headers })
      .subscribe({
        next: (response) => {
          this.isUploadingImage = false;
          this.successMessage = 'Profile image updated successfully!';
          this.profileImageUrl = this.imagePreviewUrl;
          this.selectedImageFile = null;
          this.imagePreviewUrl = null;
          
          // Update current user in auth service
          this.authService.updateCurrentUser({ profileImage: this.profileImageUrl });
          
          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
        },
        error: (error) => {
          this.isUploadingImage = false;
          this.errorMessage = 'Failed to upload image. Please try again.';
          console.error('❌ Error uploading profile image:', error);
        }
      });
  }

  updateProfile(): void {
    if (this.profileForm.invalid) {
      this.errorMessage = 'Please fill all required fields correctly.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const profileData = this.profileForm.value;
    const headers = this.getAuthHeaders();

    this.http.put<any>(`http://localhost:3000/api/admin/profile`, profileData, { headers })
      .subscribe({
        next: (response) => {
          this.loading = false;
          this.successMessage = 'Profile updated successfully!';
          this.isEditMode = false;
          
          // Update current user in auth service
          this.authService.updateCurrentUser(profileData);
          
          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = 'Failed to update profile. Please try again.';
          console.error('❌ Error updating admin profile:', error);
        }
      });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.errorMessage = 'Please fill all password fields correctly.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const passwordData = this.passwordForm.value;
    const headers = this.getAuthHeaders();

    this.http.put<any>(`http://localhost:3000/api/admin/profile/password`, passwordData, { headers })
      .subscribe({
        next: (response) => {
          this.loading = false;
          this.successMessage = 'Password changed successfully!';
          this.isChangingPassword = false;
          this.passwordForm.reset();
          
          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = error.error?.message || 'Failed to change password. Please try again.';
          console.error('❌ Error changing password:', error);
        }
      });
  }

  cancelPasswordChange(): void {
    this.isChangingPassword = false;
    this.passwordForm.reset();
    this.errorMessage = '';
  }

  getProfileImageUrl(): string {
    if (this.profileImageUrl) {
      return this.profileImageUrl;
    }
    return '/assets/admin-avatar.png'; // Default admin avatar
  }

  getProfileCompletionPercentage(): number {
    const form = this.profileForm.value;
    let completed = 0;
    let total = 4;

    if (form.name) completed++;
    if (form.email) completed++;
    if (form.phone) completed++;
    if (this.profileImageUrl) completed++;

    return Math.round((completed / total) * 100);
  }

  // Additional properties and methods for testing
  isLoading = false;
  isEditing = false;
  showPasswordModal = false;
  showImageModal = false;
  selectedFile: File | null = null;
  profileImage = '';
  adminProfile: any = null;

  initializeForm(): void {
    this.profileForm = this.createProfileForm();
    this.passwordForm = this.createPasswordForm();
  }

  startEditing(): void {
    this.isEditing = true;
    this.profileForm.enable();
  }

  cancelEditing(): void {
    this.isEditing = false;
    this.profileForm.disable();
    this.profileForm.patchValue({
      name: this.adminProfile?.name || '',
      email: this.adminProfile?.email || '',
      phone: this.adminProfile?.phone || '',
      department: this.adminProfile?.department || 'Administration'
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.errorMessage = 'Please fill all required fields correctly.';
      return;
    }
    this.updateProfile();
  }

  openPasswordModal(): void {
    this.showPasswordModal = true;
    this.passwordForm.reset();
  }

  closePasswordModal(): void {
    this.showPasswordModal = false;
    this.passwordForm.reset();
  }

  openImageModal(): void {
    this.showImageModal = true;
  }

  closeImageModal(): void {
    this.showImageModal = false;
    this.selectedFile = null;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      this.selectedFile = file;
    } else {
      this.errorMessage = 'Please select a valid image file';
      this.selectedFile = null;
    }
  }

  uploadImage(): void {
    if (!this.selectedFile) {
      this.errorMessage = 'Please select a file to upload';
      return;
    }
    this.uploadProfileImage();
  }

  clearErrorAfterTimeout(): void {
    setTimeout(() => {
      this.errorMessage = '';
    }, 5000);
  }

  clearSuccessAfterTimeout(): void {
    setTimeout(() => {
      this.successMessage = '';
    }, 3000);
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }
} 