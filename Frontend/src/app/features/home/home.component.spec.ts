import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of } from 'rxjs';

import { HomeComponent } from './home.component';
import { ContentService, HomepageContent } from '../../core/services/content.service';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let contentService: jasmine.SpyObj<ContentService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ContentService', [
      'getContentBySection',
      'getLegacyItems',
      'getContactInfo'
    ]);

    await TestBed.configureTestingModule({
      imports: [HomeComponent, RouterTestingModule, HttpClientTestingModule],
      providers: [
        { provide: ContentService, useValue: spy }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    contentService = TestBed.inject(ContentService) as jasmine.SpyObj<ContentService>;
    
    // Setup default mock returns with proper interface
    const mockHomepageContent: HomepageContent = {
      id: '1',
      section_name: 'about',
      title: 'Test Title',
      content: 'Test Content',
      display_order: 1,
      is_active: true,
      created_at: '2023-01-01',
      updated_at: '2023-01-01'
    };
    
    contentService.getContentBySection.and.returnValue(of(mockHomepageContent));
    contentService.getLegacyItems.and.returnValue(of([]));
    contentService.getContactInfo.and.returnValue(of([]));
    
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
