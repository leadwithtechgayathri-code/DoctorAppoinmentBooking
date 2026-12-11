import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ContentService, ContactInfo } from '../../core/services/content.service';

@Component({
  selector: 'app-guest-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './guest-navbar.component.html',
  styleUrls: []
})
export class GuestNavbarComponent implements OnInit {
  isMobileMenuOpen = false;
  contactInfo: ContactInfo[] = [];
  emergencyContact: string = '999-999-1234'; // Default fallback

  constructor(private contentService: ContentService) { }

  ngOnInit(): void {
    this.loadContactInfo();
  }

  loadContactInfo(): void {
    this.contentService.getContactInfo().subscribe({
      next: (contactInfo) => {
        this.contactInfo = contactInfo;
        // Find emergency contact
        const emergency = contactInfo.find(contact => contact.contact_type === 'emergency_phone');
        if (emergency) {
          this.emergencyContact = emergency.value;
        }
        console.log('✅ Guest navbar contact info loaded:', contactInfo);
      },
      error: (error) => {
        console.error('❌ Error loading guest navbar contact info:', error);
      }
    });
  }

  getPhoneNumber(): string {
    return this.emergencyContact ? this.emergencyContact.replace(/[^0-9]/g, '') : '';
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }
} 