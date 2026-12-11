import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  // Updated to use new organized backend endpoints
  private readonly API_URL = 'http://localhost:3000/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  // Get patient profile details - Updated to use new organized endpoint
  getPatientProfile(userId: string): Observable<any> {
    console.log('🏥 Getting patient profile for user ID:', userId);
    return this.http.get(`${this.API_URL}/patient/profile/${userId}`, {
      headers: this.getAuthHeaders()
    });
  }

  // Update patient profile - Updated to use new organized endpoint
  updatePatientProfile(userId: string, profileData: any): Observable<any> {
    console.log('📝 Updating patient profile for user ID:', userId);
    console.log('📦 Profile data:', profileData);

    return this.http.put(`${this.API_URL}/patient/profile/${userId}`, profileData, {
      headers: this.getAuthHeaders()
    });
  }

  // Get doctor profile details - Updated to use new organized endpoint
  getDoctorProfile(userId: string): Observable<any> {
    console.log('👨‍⚕️ Getting doctor profile for user ID:', userId);
    return this.http.get(`${this.API_URL}/doctor/profile/${userId}`, {
      headers: this.getAuthHeaders()
    });
  }

  // Get doctor profile by doctor ID - for admin appointment management
  getDoctorProfileByDoctorId(doctorId: string): Observable<any> {
    console.log('👨‍⚕️ Getting doctor profile by doctor ID:', doctorId);
    return this.http.get(`${this.API_URL}/doctor/doctor/${doctorId}`, {
      headers: this.getAuthHeaders()
    });
  }

  // Update doctor profile - Updated to use new organized endpoint
  updateDoctorProfile(userId: string, profileData: any): Observable<any> {
    console.log('📝 Updating doctor profile for user ID:', userId);
    console.log('📦 Profile data:', profileData);

    return this.http.put(`${this.API_URL}/doctor/profile/${userId}`, profileData, {
      headers: this.getAuthHeaders()
    });
  }

  // Get profile based on user role
  getProfile(userId: string, role: string): Observable<any> {
    if (role === 'PATIENT') {
      return this.getPatientProfile(userId);
    } else if (role === 'DOCTOR') {
      return this.getDoctorProfile(userId);
    } else {
      throw new Error('Invalid role for profile retrieval');
    }
  }

  // Update profile based on user role
  updateProfile(userId: string, role: string, profileData: any): Observable<any> {
    if (role === 'PATIENT') {
      return this.updatePatientProfile(userId, profileData);
    } else if (role === 'DOCTOR') {
      return this.updateDoctorProfile(userId, profileData);
    } else {
      throw new Error('Invalid role for profile update');
    }
  }

  // Calculate profile completion percentage
  calculateProfileCompletion(profileData: any, role: string): number {
    let totalFields = 0;
    let completedFields = 0;

    if (role === 'PATIENT') {
      const patientFields = [
        'full_name', 'gender', 'dateOfBirth', 'address', 'city', 'state', 'country',
        'zipCode', 'phone', 'contact_number', 'emergencyContact', 'emergencyPhone',
        'emergencyRelation', 'occupation', 'preferredLanguage', 'bloodType',
        'allergies', 'chronicConditions', 'currentMedications', 'previousSurgeries',
        'familyMedicalHistory', 'primaryCarePhysician', 'medicalHistory',
        'alcoholConsumption', 'smokingStatus', 'exerciseFrequency'
      ];

      totalFields = patientFields.length;
      patientFields.forEach(field => {
        if (profileData[field] && profileData[field] !== 'To be filled' &&
            profileData[field] !== 'Not specified' && profileData[field] !== 'None') {
          completedFields++;
        }
      });
    } else if (role === 'DOCTOR') {
      const doctorFields = [
        'full_name', 'qualification', 'experience', 'contact_number', 'department',
        'gender', 'languages', 'licence_key', 'schedule'
      ];

      totalFields = doctorFields.length;
      doctorFields.forEach(field => {
        if (profileData[field] && profileData[field] !== 'To be filled' &&
            profileData[field] !== 'Not specified') {
          completedFields++;
        }
      });
    }

    return totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;
  }
}
