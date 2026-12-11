import { Component, OnDestroy, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../../core/services/auth.service';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Subscription } from 'rxjs';

import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
  standalone: true,
  imports: [CommonModule]
})
export class SidebarComponent implements OnDestroy {
  showLogoutModal = false;
  private routerSubscription: Subscription;

  @HostListener('document:keydown.escape', ['$event'])
  handleEscapeKey(event: KeyboardEvent) {
    if (this.showLogoutModal) {
      this.closeLogoutModal();
    }
  }

  // Debug method to check for duplicate modals
  checkForDuplicateModals(): void {
    const modals = document.querySelectorAll('[data-modal-id="admin-logout-modal"]');
    console.log(`🔍 Found ${modals.length} logout modals in DOM`);
    if (modals.length > 1) {
      console.warn('⚠️ Multiple logout modals detected! This might cause UI issues.');
      modals.forEach((modal, index) => {
        console.log(`Modal ${index + 1}:`, modal);
      });
    }
  }

  openLogoutModal() {
    // Check for duplicates first
    this.checkForDuplicateModals();
    
    // Prevent multiple modals
    if (!this.showLogoutModal) {
      console.log('🔓 Opening logout modal...');
      console.log('📍 Current modal state:', this.showLogoutModal);
      this.showLogoutModal = true;
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
      
      // Check if modal is actually in DOM
      setTimeout(() => {
        const modals = document.querySelectorAll('[data-modal-id="admin-logout-modal"]');
        console.log(`🔍 After opening: Found ${modals.length} logout modals in DOM`);
        if (modals.length > 0) {
          console.log('✅ Modal found in DOM:', modals[0]);
        } else {
          console.warn('⚠️ No modal found in DOM after opening!');
        }
      }, 100);
    } else {
      console.log('⚠️ Logout modal is already open, preventing duplicate');
    }
  }

  closeLogoutModal() {
    console.log('🔒 Closing logout modal...');
    this.showLogoutModal = false;
    // Restore body scroll
    document.body.style.overflow = 'auto';
  }
  activeRoute = 'dashboard';
  adminProfile = {
    name: 'Admin User',
    email: 'admin@example.com',
    avatar: ''
  };

  constructor(
    private router: Router,
    private authService: AuthService, // Inject AuthService
    private http: HttpClient
  ) {
    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        const urlParts = event.urlAfterRedirects.split('/');
        if (urlParts.length > 2 && urlParts[1] === 'admin') {
          this.activeRoute = urlParts[2] || 'dashboard';
        }
      });
    
    // Load admin profile data
    this.loadAdminProfile();
  }

  ngOnDestroy() {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    // Ensure modal is closed and body scroll is restored
    if (this.showLogoutModal) {
      console.log('🧹 Cleaning up logout modal on component destroy');
      this.showLogoutModal = false;
    }
    document.body.style.overflow = 'auto';
  }

  navigateTo(route: string) {
    this.activeRoute = route;
    this.router.navigate([`/admin/${route}`]);
  }

  logout() {
    // Close modal first
    this.closeLogoutModal();
    
    // Use the main auth service logout method for consistency
    this.authService.logout();
  }

  loadAdminProfile(): void {
    const currentUser = this.authService.currentUserValue;
    if (currentUser) {
      // Set basic info from current user
      this.adminProfile = {
        name: currentUser.name || 'Admin User',
        email: currentUser.email || 'admin@example.com',
        avatar: ''
      };

      // Fetch full profile data from backend
      const token = this.authService.getAuthToken();
      const headers = new HttpHeaders({
        'Authorization': token ? `Bearer ${token}` : ''
      });

      this.http.get<any>('http://localhost:3000/api/admin/profile', { headers })
        .subscribe({
          next: (profile) => {
            this.adminProfile = {
              name: profile.name || currentUser.name || 'Admin User',
              email: profile.email || currentUser.email || 'admin@example.com',
              avatar: profile.profileImage ? `data:image/jpeg;base64,${profile.profileImage}` : ''
            };
          },
          error: (error) => {
            console.error('❌ Error loading admin profile:', error);
            // Fallback to current user data
            this.adminProfile = {
              name: currentUser.name || 'Admin User',
              email: currentUser.email || 'admin@example.com',
              avatar: currentUser.profileImage ? `data:image/jpeg;base64,${currentUser.profileImage}` : ''
            };
          }
        });
    }
  }

  // Method to refresh profile (can be called from other components)
  refreshProfile(): void {
    this.loadAdminProfile();
  }
}
