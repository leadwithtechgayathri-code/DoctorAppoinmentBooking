import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContentService, HomepageContent, Banner, LegacyItem, Specialty, ContactInfo } from '../../../../core/services/content.service';

// Using interfaces from ContentService

@Component({
  selector: 'app-content-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './content-management.component.html',
  styleUrls: ['./content-management.component.css']
})
export class ContentManagementComponent implements OnInit {
  activeSection: string = 'banners';
  banners: Banner[] = [];
  legacyItems: LegacyItem[] = [];
  specialties: Specialty[] = [];
  contactInfo: ContactInfo[] = [];
  homepageContent: any = {
    about: { title: '', content: '' },
    legacy: { title: '', items: [] },
    specialties: { title: '', intro: '', items: [] },
    findDoctor: { title: '', subtitle: '', description: '', buttonText: '' },
    feedback: { imageUrl: '' }
  };
  bannerForm: FormGroup;
  isBannerFormVisible = false;
  isContentEditorVisible = false;
  currentEditingSection = '';
  emergencyPhone = '999-999-1234';
  hospitalAddress = '123, Main Street, Coimbatore, India, PIN-641001';
  today = new Date();
  loading = false;

  constructor(private fb: FormBuilder, private contentService: ContentService) {
    this.bannerForm = this.fb.group({
      id: [null],
      title: ['', Validators.required],
      subtitle: ['', Validators.required],
      description: ['', Validators.required],
      button_text: [''],
      button_link: [''],
      display_order: [1, [Validators.required, Validators.min(1)]],
      status: ['active', Validators.required],
      image_url: ['', Validators.required]
    });

    // Make document available to the template
    (this as any).document = document;
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    
    // Load banners
    this.contentService.getAllBanners().subscribe({
      next: (banners) => {
        this.banners = banners;
        this.sortBanners();
        console.log('Loaded banners:', banners);
      },
      error: (error) => {
        console.error('Error loading banners:', error);
      }
    });

    // Load legacy items
    this.contentService.getLegacyItems().subscribe({
      next: (items) => {
        this.legacyItems = items;
        console.log('Loaded legacy items:', items);
      },
      error: (error) => {
        console.error('Error loading legacy items:', error);
      }
    });

    // Load specialties
    this.contentService.getSpecialties().subscribe({
      next: (specialties) => {
        this.specialties = specialties;
        console.log('Loaded specialties:', specialties);
      },
      error: (error) => {
        console.error('Error loading specialties:', error);
      }
    });

    // Load contact info
    this.contentService.getContactInfo().subscribe({
      next: (contactInfo) => {
        this.contactInfo = contactInfo;
        console.log('Loaded contact info:', contactInfo);
        
        // Populate form fields with current values
        const emergencyContact = contactInfo.find(contact => contact.contact_type === 'emergency_phone');
        if (emergencyContact) {
          this.emergencyPhone = emergencyContact.value;
        }
        
        const hospitalContact = contactInfo.find(contact => contact.contact_type === 'hospital_address');
        if (hospitalContact) {
          this.hospitalAddress = hospitalContact.value;
        }
      },
      error: (error) => {
        console.error('Error loading contact info:', error);
      }
    });

    // Load homepage content
    this.contentService.getHomepageContent().subscribe({
      next: (content) => {
        this.homepageContent = this.organizeContent(content);
        console.log('Loaded homepage content:', content);
        console.log('Organized content:', this.homepageContent);
      },
      error: (error) => {
        console.error('Error loading homepage content:', error);
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  organizeContent(content: HomepageContent[]): any {
    const organized: any = {
      about: { title: '', content: '' },
      legacy: { title: '', items: [] },
      specialties: { title: '', intro: '', items: [] },
      findDoctor: { title: '', subtitle: '', description: '', buttonText: '' },
      feedback: { imageUrl: '' }
    };
    
    content.forEach(item => {
      switch (item.section_name) {
        case 'about':
          organized.about = {
            title: item.title || '',
            content: item.content || ''
          };
          break;
        case 'legacy':
          organized.legacy = {
            title: item.title || '',
            items: this.legacyItems.map(item => ({
              icon: item.icon_class || '',
              title: item.title || '',
              description: item.description || ''
            }))
          };
          break;
        case 'specialties':
          organized.specialties = {
            title: item.title || '',
            intro: item.content || '',
            items: this.specialties.map(item => ({
              icon: item.icon_class || '',
              title: item.title || '',
              description: item.description || ''
            }))
          };
          break;
        case 'find-doctor':
          organized.findDoctor = {
            title: item.title || '',
            subtitle: item.subtitle || '',
            description: item.description || '',
            buttonText: item.button_text || ''
          };
          break;
      }
    });

    return organized;
  }

  sortBanners(): void {
    this.banners.sort((a, b) => a.display_order - b.display_order);
  }

  showSection(section: string): void {
    this.activeSection = section;
  }

  addBanner(): void {
    this.bannerForm.reset({
      display_order: 1,
      status: 'active'
    });
    this.isBannerFormVisible = true;
  }

  editBanner(banner: Banner): void {
    this.bannerForm.patchValue(banner);
    this.isBannerFormVisible = true;
  }

  deleteBanner(id: string): void {
    if (confirm('Are you sure you want to delete this banner?')) {
      this.contentService.deleteBanner(id).subscribe({
        next: () => {
          this.banners = this.banners.filter(b => b.id !== id);
        },
        error: (error) => {
          console.error('Error deleting banner:', error);
        }
      });
    }
  }

  saveBanner(): void {
    if (this.bannerForm.invalid) return;

    const bannerData = this.bannerForm.value;

    if (bannerData.id) {
      // Update existing banner
      this.contentService.updateBanner(bannerData.id, bannerData).subscribe({
        next: () => {
          const index = this.banners.findIndex(b => b.id === bannerData.id);
          if (index !== -1) {
            this.banners[index] = { ...this.banners[index], ...bannerData };
          }
          this.sortBanners();
          this.isBannerFormVisible = false;
        },
        error: (error) => {
          console.error('Error updating banner:', error);
        }
      });
    } else {
      // Add new banner
      const { id, ...newBannerData } = bannerData;
      this.contentService.createBanner(newBannerData).subscribe({
        next: (response) => {
          this.banners.push({ ...bannerData, id: response.id });
          this.sortBanners();
          this.isBannerFormVisible = false;
        },
        error: (error) => {
          console.error('Error creating banner:', error);
        }
      });
    }
  }

  openContentEditor(section: string): void {
    this.currentEditingSection = section;
    this.isContentEditorVisible = true;
  }

  saveContent(): void {
    // Save content based on current editing section
    switch (this.currentEditingSection) {
      case 'about':
        this.contentService.updateHomepageContent('about', {
          title: this.homepageContent.about.title,
          content: this.homepageContent.about.content
        }).subscribe({
          next: () => {
            this.isContentEditorVisible = false;
          },
          error: (error) => {
            console.error('Error saving about content:', error);
          }
        });
        break;
      case 'legacy':
        this.contentService.updateHomepageContent('legacy', {
          title: this.homepageContent.legacy.title
        }).subscribe({
          next: () => {
            this.isContentEditorVisible = false;
            console.log('✅ Legacy content updated successfully');
          },
          error: (error) => {
            console.error('Error saving legacy content:', error);
          }
        });
        break;
      case 'find-doctor':
        this.contentService.updateHomepageContent('find-doctor', {
          title: this.homepageContent.findDoctor.title,
          subtitle: this.homepageContent.findDoctor.subtitle,
          description: this.homepageContent.findDoctor.description,
          button_text: this.homepageContent.findDoctor.buttonText
        }).subscribe({
          next: () => {
            this.isContentEditorVisible = false;
          },
          error: (error) => {
            console.error('Error saving find-doctor content:', error);
          }
        });
        break;
      default:
        this.isContentEditorVisible = false;
    }
  }

  updateEmergencyContact(): void {
    this.contentService.updateContactInfo('emergency_phone', {
      title: 'Emergency Contact',
      value: this.emergencyPhone
    }).subscribe({
      next: () => {
        console.log('✅ Emergency contact updated successfully:', this.emergencyPhone);
        alert(`Emergency contact updated to: ${this.emergencyPhone}`);
        // Refresh contact info
        this.loadData();
      },
      error: (error) => {
        console.error('Error updating emergency contact:', error);
        alert('Error updating emergency contact. Please try again.');
      }
    });
  }

  updateHospitalAddress(): void {
    this.contentService.updateContactInfo('hospital_address', {
      title: 'Hospital Location',
      value: this.hospitalAddress
    }).subscribe({
      next: () => {
        console.log('✅ Hospital address updated successfully:', this.hospitalAddress);
        alert(`Hospital address updated to: ${this.hospitalAddress}`);
        // Refresh contact info
        this.loadData();
      },
      error: (error) => {
        console.error('Error updating hospital address:', error);
        alert('Error updating hospital address. Please try again.');
      }
    });
  }

  onFileSelected(event: Event, type: string): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        if (type === 'feedback') {
          this.homepageContent.feedback.imageUrl = e.target.result;
        } else {
          this.bannerForm.patchValue({ image_url: e.target.result });
        }
      };
      reader.readAsDataURL(input.files[0]);
    }
  }

  triggerFileInput(id: string): void {
    const element = document.getElementById(id);
    if (element) {
      element.click();
    }
  }

  // Legacy Item Management Methods
  updateLegacyItem(item: LegacyItem): void {
    this.contentService.updateLegacyItem(item.id, {
      title: item.title,
      description: item.description,
      icon_class: item.icon_class,
      display_order: item.display_order,
      is_active: item.is_active
    }).subscribe({
      next: () => {
        console.log('✅ Legacy item updated successfully:', item.title);
        // Refresh the legacy items list
        this.loadData();
      },
      error: (error) => {
        console.error('Error updating legacy item:', error);
      }
    });
  }

  deleteLegacyItem(itemId: string): void {
    if (confirm('Are you sure you want to delete this legacy item?')) {
      this.contentService.deleteLegacyItem(itemId).subscribe({
        next: () => {
          console.log('✅ Legacy item deleted successfully');
          // Remove from local array
          this.legacyItems = this.legacyItems.filter(item => item.id !== itemId);
        },
        error: (error) => {
          console.error('Error deleting legacy item:', error);
        }
      });
    }
  }

  createLegacyItem(): void {
    const newItem: Omit<LegacyItem, 'id' | 'created_at' | 'updated_at'> = {
      title: 'New Legacy Item',
      description: 'Description for new legacy item',
      icon_class: 'fas fa-star',
      display_order: this.legacyItems.length + 1,
      is_active: true
    };

    this.contentService.createLegacyItem(newItem).subscribe({
      next: (response) => {
        console.log('✅ Legacy item created successfully:', response);
        // Refresh the legacy items list
        this.loadData();
      },
      error: (error) => {
        console.error('Error creating legacy item:', error);
      }
    });
  }
}
