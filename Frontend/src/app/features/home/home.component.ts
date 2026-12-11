import { Component, HostListener, OnInit } from '@angular/core';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { FooterComponent } from '../../shared/footer/footer.component';
import { DepartmentCardComponent } from '../../shared/department-card/department-card.component';
import { GFeedbackComponent } from '../../shared/g-feedback/g-feedback.component';
import { HospitalSliderComponent } from '../../hospital-slider/hospital-slider.component';
import { ContentService, HomepageContent, LegacyItem } from '../../core/services/content.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    NavbarComponent,
    FooterComponent,
    DepartmentCardComponent,
    GFeedbackComponent,
    HospitalSliderComponent,
    CommonModule
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  isScrollButtonVisible = false;
  aboutContent: HomepageContent | null = null;
  legacyContent: HomepageContent | null = null;
  findDoctorContent: HomepageContent | null = null;
  legacyItems: LegacyItem[] = [];
  loading = true;
  error = false;

  constructor(private contentService: ContentService) {}

  ngOnInit(): void {
    this.loading = true;
    this.error = false;
    
    console.log('🚀 Initializing home component...');
    
    // Load content sequentially to debug
    this.loadAboutContent()
      .then(() => this.loadLegacyContent())
      .then(() => this.loadFindDoctorContent())
      .then(() => this.loadLegacyItems())
      .then(() => {
        this.loading = false;
        console.log('✅ All content loaded successfully');
      })
      .catch((error) => {
        console.error('❌ Error loading content:', error);
        this.error = true;
        this.loading = false;
      });
  }

  loadAboutContent(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.contentService.getContentBySection('about').subscribe({
        next: (content) => {
          this.aboutContent = content;
          console.log('✅ About content loaded:', content);
          resolve();
        },
        error: (error) => {
          console.error('❌ Error loading about content:', error);
          reject(error);
        }
      });
    });
  }

  loadLegacyContent(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.contentService.getContentBySection('legacy').subscribe({
        next: (content) => {
          this.legacyContent = content;
          console.log('✅ Legacy content loaded:', content);
          resolve();
        },
        error: (error) => {
          console.error('❌ Error loading legacy content:', error);
          reject(error);
        }
      });
    });
  }

  loadFindDoctorContent(): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log('🔍 Loading find doctor content...');
      this.contentService.getContentBySection('find-doctor').subscribe({
        next: (content) => {
          this.findDoctorContent = content;
          console.log('✅ Find doctor content loaded:', content);
          console.log('✅ Find doctor content title:', content?.title);
          console.log('✅ Find doctor content subtitle:', content?.subtitle);
          console.log('✅ Find doctor content description:', content?.description);
          console.log('✅ Find doctor content button_text:', content?.button_text);
          resolve();
        },
        error: (error) => {
          console.error('❌ Error loading find doctor content:', error);
          this.error = true;
          reject(error);
        }
      });
    });
  }

  loadLegacyItems(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.contentService.getLegacyItems().subscribe({
        next: (items) => {
          this.legacyItems = items;
          console.log('✅ Legacy items loaded:', items);
          resolve();
        },
        error: (error) => {
          console.error('❌ Error loading legacy items:', error);
          this.error = true;
          reject(error);
        }
      });
    });
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.isScrollButtonVisible = window.scrollY > 300;
  }

  scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
}
