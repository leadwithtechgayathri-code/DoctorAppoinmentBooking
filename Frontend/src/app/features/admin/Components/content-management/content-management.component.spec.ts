import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of } from 'rxjs';

import { ContentManagementComponent } from './content-management.component';
import { ContentService } from '../../../../core/services/content.service';

describe('ContentManagementComponent', () => {
  let component: ContentManagementComponent;
  let fixture: ComponentFixture<ContentManagementComponent>;
  let contentService: jasmine.SpyObj<ContentService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ContentService', [
      'getAllBanners',
      'getLegacyItems', 
      'getSpecialties',
      'getContactInfo',
      'getHomepageContent',
      'createBanner',
      'updateBanner',
      'deleteBanner',
      'updateHomepageContent',
      'updateContactInfo',
      'updateLegacyItem',
      'deleteLegacyItem',
      'createLegacyItem'
    ]);

    await TestBed.configureTestingModule({
      imports: [
        ContentManagementComponent,
        ReactiveFormsModule,
        FormsModule,
        CommonModule,
        HttpClientTestingModule
      ],
      providers: [
        { provide: ContentService, useValue: spy }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContentManagementComponent);
    component = fixture.componentInstance;
    contentService = TestBed.inject(ContentService) as jasmine.SpyObj<ContentService>;
    
    // Setup default mock returns
    contentService.getAllBanners.and.returnValue(of([]));
    contentService.getLegacyItems.and.returnValue(of([]));
    contentService.getSpecialties.and.returnValue(of([]));
    contentService.getContactInfo.and.returnValue(of([]));
    contentService.getHomepageContent.and.returnValue(of([]));
    
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.activeSection).toBe('banners');
    expect(component.banners).toBeDefined();
    expect(component.isBannerFormVisible).toBe(false);
    expect(component.isContentEditorVisible).toBe(false);
  });

  it('should show section correctly', () => {
    component.showSection('about');
    expect(component.activeSection).toBe('about');
  });
});
