import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface HomepageContent {
  id: string;
  section_name: string;
  title?: string;
  content?: string;
  subtitle?: string;
  description?: string;
  button_text?: string;
  button_link?: string;
  image_url?: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  image_url: string;
  button_text?: string;
  button_link?: string;
  display_order: number;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface LegacyItem {
  id: string;
  icon_class?: string;
  title: string;
  description?: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Specialty {
  id: string;
  title: string;
  description?: string;
  icon_class?: string;
  gradient_from?: string;
  gradient_to?: string;
  hover_color?: string;
  text_color?: string;
  secondary_icon?: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContactInfo {
  id: string;
  contact_type: string;
  title?: string;
  value: string;
  icon_class?: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class ContentService {
  private apiUrl = 'http://localhost:3000/api/content';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('authToken');
    console.log('🔐 Content Service - Token check:', { hasToken: !!token, tokenLength: token?.length });
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  // Homepage Content Methods (public GET endpoints)
  getHomepageContent(): Observable<HomepageContent[]> {
    return this.http.get<HomepageContent[]>(`${this.apiUrl}/homepage`);
  }

  getContentBySection(sectionName: string): Observable<HomepageContent> {
    console.log(`🔍 Fetching content for section: ${sectionName}`);
    console.log(`🔍 API URL: ${this.apiUrl}/homepage/${sectionName}`);
    return this.http.get<HomepageContent>(`${this.apiUrl}/homepage/${sectionName}`);
  }

  updateHomepageContent(sectionName: string, content: Partial<HomepageContent>): Observable<any> {
    return this.http.put(`${this.apiUrl}/homepage/${sectionName}`, content, { headers: this.getHeaders() });
  }

  // Banner Methods
  getAllBanners(): Observable<Banner[]> {
    return this.http.get<Banner[]>(`${this.apiUrl}/banners`);
  }

  createBanner(banner: Omit<Banner, 'id' | 'created_at' | 'updated_at'>): Observable<any> {
    return this.http.post(`${this.apiUrl}/banners`, banner, { headers: this.getHeaders() });
  }

  updateBanner(bannerId: string, banner: Partial<Banner>): Observable<any> {
    return this.http.put(`${this.apiUrl}/banners/${bannerId}`, banner, { headers: this.getHeaders() });
  }

  deleteBanner(bannerId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/banners/${bannerId}`, { headers: this.getHeaders() });
  }

  // Legacy Items Methods
  getLegacyItems(): Observable<LegacyItem[]> {
    return this.http.get<LegacyItem[]>(`${this.apiUrl}/legacy-items`);
  }

  createLegacyItem(item: Omit<LegacyItem, 'id' | 'created_at' | 'updated_at'>): Observable<any> {
    return this.http.post(`${this.apiUrl}/legacy-items`, item, { headers: this.getHeaders() });
  }

  updateLegacyItem(itemId: string, item: Partial<LegacyItem>): Observable<any> {
    return this.http.put(`${this.apiUrl}/legacy-items/${itemId}`, item, { headers: this.getHeaders() });
  }

  deleteLegacyItem(itemId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/legacy-items/${itemId}`, { headers: this.getHeaders() });
  }

  // Specialties Methods
  getSpecialties(): Observable<Specialty[]> {
    return this.http.get<Specialty[]>(`${this.apiUrl}/specialties`);
  }

  createSpecialty(specialty: Omit<Specialty, 'id' | 'created_at' | 'updated_at'>): Observable<any> {
    return this.http.post(`${this.apiUrl}/specialties`, specialty, { headers: this.getHeaders() });
  }

  updateSpecialty(specialtyId: string, specialty: Partial<Specialty>): Observable<any> {
    return this.http.put(`${this.apiUrl}/specialties/${specialtyId}`, specialty, { headers: this.getHeaders() });
  }

  deleteSpecialty(specialtyId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/specialties/${specialtyId}`, { headers: this.getHeaders() });
  }

  // Contact Info Methods
  getContactInfo(): Observable<ContactInfo[]> {
    return this.http.get<ContactInfo[]>(`${this.apiUrl}/contact-info`);
  }

  updateContactInfo(contactType: string, contactInfo: Partial<ContactInfo>): Observable<any> {
    return this.http.put(`${this.apiUrl}/contact-info/${contactType}`, contactInfo, { headers: this.getHeaders() });
  }
} 