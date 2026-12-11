import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Subscription } from 'rxjs';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-doctor-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './doctor-sidebar.component.html',
  styleUrls: ['./doctor-sidebar.component.css']
})
export class DoctorSidebarComponent implements OnInit, OnDestroy {
  @ViewChild('fileInput') fileInput!: ElementRef;
  
  currentUser: any = null;
  notifications = 0;
  profileImageUrl: string | null = null;
  private currentUserSubscription: Subscription = new Subscription();
  showLogoutModal = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    console.log('🔄 Doctor sidebar initializing...');
    this.loadCurrentUser();
    this.loadProfileImage();
    this.currentUserSubscription = this.authService.getCurrentUser().subscribe(user => {
      console.log('👤 Current user updated in sidebar:', user);
      this.currentUser = user;
      this.loadProfileImage();
    });
  }

  ngOnDestroy(): void {
    if (this.currentUserSubscription) {
      this.currentUserSubscription.unsubscribe();
    }
  }

  loadCurrentUser(): void {
    this.currentUser = this.authService.currentUserValue;
  }

  private loadProfileImage(): void {
    const user = this.authService.currentUserValue;
    if (user) {
      console.log('🖼️ Loading profile image for sidebar user:', user);
      console.log('🆔 User ID:', user.id);
      console.log('📧 User Email:', user.email);
      console.log('👤 User Name:', user.name);
      console.log('🎭 User Role:', user.role);
      
      // Try multiple approaches to get the profile image
      this.tryLoadProfileImage(user);
    } else {
      console.log('❌ No current user found for sidebar image loading');
      this.profileImageUrl = null;
    }
  }

  private tryLoadProfileImage(user: any): void {
    console.log('🔍 Starting profile image load for user ID:', user.id);
    
    // Get the doctor profile to access the avatar from database
    this.authService.getDoctorDetails(user.id).subscribe({
      next: (profile) => {
        console.log('✅ Got doctor profile for sidebar:', profile);
        console.log('🔍 Profile ID:', profile.id);
        console.log('🔍 Profile full_name:', profile.full_name);
        console.log('🔍 Profile avatar data:', profile.avatar ? 'Present' : 'Not present');
        
        if (profile.avatar) {
          console.log('📊 Avatar type:', profile.avatar.startsWith('data:image/') ? 'Base64' : 'Other format');
          console.log('📏 Avatar length:', profile.avatar.length);
          console.log('📄 Avatar preview (first 100 chars):', profile.avatar.substring(0, 100));
        }
        
        // Only use base64 avatar from database
        if (profile.avatar && profile.avatar.startsWith('data:image/')) {
          console.log('✅ Found base64 avatar in database for sidebar (length:', profile.avatar.length, ')');
          // Test the base64 image before setting it
          this.testBase64Image(profile.avatar).then(isValid => {
            if (isValid) {
              this.profileImageUrl = profile.avatar;
              console.log('✅ Profile image set successfully from database base64');
              console.log('🖼️ Profile image URL set to:', this.profileImageUrl ? 'Base64 data present' : 'null');
            } else {
              console.log('❌ Invalid base64 image, using default');
              this.profileImageUrl = null;
            }
          });
        } else {
          console.log('❌ No base64 avatar found in database for sidebar, using default');
          console.log('🔍 Avatar value:', profile.avatar);
          this.profileImageUrl = null;
        }
      },
      error: (error) => {
        console.error('❌ Error loading doctor profile for sidebar:', error);
        console.log('❌ Error details:', error.message);
        console.log('❌ Error status:', error.status);
        console.log('❌ No profile image available, using default');
        this.profileImageUrl = null;
      }
    });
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
    console.log('❌ Image failed to load, using default icon');
    this.profileImageUrl = null;
  }

  onImageLoad(): void {
    console.log('✅ Profile image loaded successfully');
  }

  refreshProfileImage(): void {
    console.log('🔄 Refreshing profile image from database...');
    this.profileImageUrl = null;
    this.loadProfileImage();
  }

  debugProfileImage(): void {
    console.log('🐛 === PROFILE IMAGE DEBUG ===');
    console.log('👤 Current User:', this.currentUser);
    console.log('🖼️ Profile Image URL:', this.profileImageUrl);
    console.log('🔍 Profile Image URL type:', typeof this.profileImageUrl);
    console.log('📏 Profile Image URL length:', this.profileImageUrl ? this.profileImageUrl.length : 0);
    
    if (this.currentUser) {
      console.log('🆔 User ID:', this.currentUser.id);
      console.log('📧 User Email:', this.currentUser.email);
      console.log('👤 User Name:', this.currentUser.name);
      console.log('🎭 User Role:', this.currentUser.role);
    }
    
    // Test the profile loading again
    this.loadProfileImage();
  }



  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      console.log('📁 File selected:', file.name);
      
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        console.log('❌ File too large, max 5MB allowed');
        alert('File too large. Please select an image smaller than 5MB.');
        return;
      }
      
      // Check file type
      if (!file.type.startsWith('image/')) {
        console.log('❌ Invalid file type, only images allowed');
        alert('Please select a valid image file.');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const base64Data = e.target.result;
        console.log('✅ Image converted to base64');
        
        // Show preview immediately
        this.profileImageUrl = base64Data;
        
        // Save to database
        this.saveProfileImageToDatabase(base64Data);
      };
      reader.readAsDataURL(file);
    }
  }

  private saveProfileImageToDatabase(base64Data: string): void {
    const user = this.authService.currentUserValue;
    if (!user) {
      console.log('❌ No current user found for saving profile image');
      return;
    }

    console.log('💾 Saving profile image to database...');
    
    // Create form data for the API call
    const formData = new FormData();
    formData.append('profileImage', this.base64ToBlob(base64Data), 'profile.jpg');
    
    // Update the doctor profile with the new avatar
    this.http.put(`http://localhost:3000/api/doctor/profile/${user.id}`, formData)
      .subscribe({
        next: (response) => {
          console.log('✅ Profile image saved to database successfully');
          // Refresh the profile image to ensure it's loaded from database
          setTimeout(() => {
            this.refreshProfileImage();
          }, 500);
        },
        error: (error) => {
          console.error('❌ Error saving profile image to database:', error);
          alert('Failed to save profile image. Please try again.');
          // Remove the preview if save failed
          this.profileImageUrl = null;
        }
      });
  }

  private base64ToBlob(base64Data: string): Blob {
    const byteCharacters = atob(base64Data.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: 'image/jpeg' });
  }

  getDisplayName(): string {
    if (this.currentUser?.name) {
      return this.currentUser.name;
    }
    // Try to get name from doctor profile if available
    return 'Doctor';
  }

  getDisplayEmail(): string {
    return this.currentUser?.email || '';
  }

  logout(): void {
    this.showLogoutModal = true;
  }

  confirmLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
    this.showLogoutModal = false;
  }

  cancelLogout(): void {
    this.showLogoutModal = false;
  }

  onNavigationClick(route: string): void {
    console.log('🧭 Navigation clicked:', route);
    console.log('📍 Current URL:', this.router.url);
  }

  navigateTo(route: string): void {
    console.log('🧭 Navigating to:', route);
    this.router.navigate([`/doctor/${route}`]);
  }
}
