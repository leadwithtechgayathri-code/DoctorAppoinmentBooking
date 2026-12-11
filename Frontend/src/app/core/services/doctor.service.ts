import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';
import { Observable, of, throwError } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { UserRole } from '../models/user.model';
import { HttpHeaders, HttpClient } from '@angular/common/http';
import { catchError, tap } from 'rxjs/operators';

interface Patient {
  id: string;
  name: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  bloodType?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  emergencyRelation?: string;
  allergies?: string;
  currentMedications?: string;
  medicalHistory?: string;
  chronicConditions?: string;
  previousSurgeries?: string;
  familyMedicalHistory?: string;
  primaryCarePhysician?: string;
  preferredLanguage?: string;
  occupation?: string;
  smokingStatus?: string;
  alcoholConsumption?: string;
  exerciseFrequency?: string;
  profileCompleted?: boolean;
  profileCompletionPercentage?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class DoctorService {
  private readonly apiUrl = 'http://localhost:3000/api/doctor';

  constructor(private authService: AuthService, private http: HttpClient) {}

  private isAuthorized(): Observable<boolean> {
    return this.authService.hasRole(UserRole.DOCTOR);
  }

  // Helper method to get authentication headers
  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  // Get all patients for doctor search
  getAllPatients(): Observable<Patient[]> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<Patient[]>(`${this.apiUrl}/patients`, { headers: this.getAuthHeaders() }).pipe(
          tap(patients => console.log('✅ Retrieved all patients for doctor:', patients.length)),
          catchError(error => {
            console.error('❌ Error getting all patients:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get patients'));
          })
        );
      })
    );
  }

  // Get patient by ID
  getPatientById(patientId: string): Observable<Patient> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<Patient>(`${this.apiUrl}/patients/${patientId}`, { headers: this.getAuthHeaders() }).pipe(
          tap(patient => console.log('✅ Retrieved patient:', patient)),
          catchError(error => {
            console.error('❌ Error getting patient:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get patient'));
          })
        );
      })
    );
  }

  // Search patients by name, email, or phone
  searchPatients(searchTerm: string): Observable<Patient[]> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<Patient[]>(`${this.apiUrl}/patients/search?q=${encodeURIComponent(searchTerm)}`, { headers: this.getAuthHeaders() }).pipe(
          tap(patients => console.log('✅ Search results:', patients.length)),
          catchError(error => {
            console.error('❌ Error searching patients:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to search patients'));
          })
        );
      })
    );
  }

  // Get patients with appointments for the current doctor
  getMyPatients(): Observable<Patient[]> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<Patient[]>(`${this.apiUrl}/patients/my-patients`, { headers: this.getAuthHeaders() }).pipe(
          tap(patients => console.log('✅ Retrieved my patients:', patients.length)),
          catchError(error => {
            console.error('❌ Error getting my patients:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get my patients'));
          })
        );
      })
    );
  }

  // Get all doctors (for guest access)
  getAllDoctors(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl.replace('/doctor', '')}/public/doctors`).pipe(
      tap(doctors => console.log('✅ Retrieved all doctors:', doctors.length)),
      catchError(error => {
        console.error('❌ Error getting all doctors:', error);
        return throwError(() => new Error(error.error?.message || 'Failed to get doctors'));
      })
    );
  }

  // Get doctor by ID (for guest access)
  getDoctorById(doctorId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl.replace('/doctor', '')}/public/doctors/${doctorId}`).pipe(
      tap(doctor => console.log('✅ Retrieved doctor:', doctor)),
      catchError(error => {
        console.error('❌ Error getting doctor:', error);
        return throwError(() => new Error(error.error?.message || 'Failed to get doctor'));
      })
    );
  }

  // Get available doctors with filters (for guest access)
  getAvailableDoctors(filters: {
    date?: string;
    department?: string;
    gender?: string;
    language?: string;
    search?: string;
    showAll?: boolean;
  }): Observable<any> {
    const params = new URLSearchParams();
    
    if (filters.date) params.append('date', filters.date);
    if (filters.department) params.append('department', filters.department);
    if (filters.gender) params.append('gender', filters.gender);
    if (filters.language) params.append('language', filters.language);
    if (filters.search) params.append('search', filters.search);
    if (filters.showAll !== undefined) params.append('showAll', filters.showAll.toString());

    return this.http.get<any>(`${this.apiUrl.replace('/doctor', '')}/public/doctors/available?${params.toString()}`).pipe(
      tap(doctors => console.log('✅ Retrieved available doctors with filters:', doctors.data?.length || 0)),
      catchError(error => {
        console.error('❌ Error getting available doctors:', error);
        return throwError(() => new Error(error.error?.message || 'Failed to get available doctors'));
      })
    );
  }
} 