import { Component, OnInit } from '@angular/core';
import { ContentService, ContactInfo } from '../../core/services/content.service';

@Component({
  selector: 'app-footer',
  imports: [],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent implements OnInit {
  isMobileMenuOpen = false;
  contactInfo: ContactInfo[] = [];
  hospitalAddress: string = '123, Main Street, Coimbatore, India, PIN-641001'; // Default fallback
  emergencyContact: string = '999-999-1234'; // Default fallback
  
  sections = [
    { id: 'home', title: 'Home' },
    { id: 'about', title: 'About Us' },
    { id: 'services', title: 'Services' },
    { id: 'departments', title: 'Departments' },
    { id: 'contact', title: 'Contact Us' }
  ];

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
        // Find hospital address
        const address = contactInfo.find(contact => contact.contact_type === 'hospital_address');
        if (address) {
          this.hospitalAddress = address.value;
        }
        console.log('✅ Footer contact info loaded:', contactInfo);
      },
      error: (error) => {
        console.error('❌ Error loading footer contact info:', error);
      }
    });
  }

  getPhoneNumber(): string {
    return this.emergencyContact ? this.emergencyContact.replace(/[^0-9]/g, '') : '';
  }

  navigateTo(section: string): void {
    const element = document.getElementById(section);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      this.isMobileMenuOpen = false;
    }
  }
}
