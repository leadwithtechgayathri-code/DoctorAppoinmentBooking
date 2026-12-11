import { Injectable } from '@angular/core';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';
// Environment configuration - Updated to use new organized backend endpoints
const API_URL = 'http://localhost:3000/api/patient';

export interface PatientProfile {
  id: string;
  email: string; // Cannot be edited
  fullName: string; // Cannot be edited
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodType: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  allergies: string;
  currentMedications: string;
  medicalHistory: string;
  chronicConditions: string;
  previousSurgeries: string;
  familyMedicalHistory: string;
  primaryCarePhysician: string;
  preferredLanguage: string;
  occupation: string;
  smokingStatus: string;
  alcoholConsumption: string;
  exerciseFrequency: string;
  profileCompleted: boolean;
  profileCompletionPercentage: number;
  createdAt: Date;
  updatedAt: Date;

  // Optional alternative field names for backward compatibility
  full_name?: string;
  name?: string;
  contact_number?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  emergencyRelation?: string;
  medications?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PatientProfileService {
  private profileSubject = new BehaviorSubject<PatientProfile | null>(null);
  public profile$ = this.profileSubject.asObservable();
  private apiUrl = API_URL;

  constructor(
    private authService: AuthService,
    private http: HttpClient
  ) {
    this.loadCurrentUserProfile();
  }

  // Helper method to get authentication headers
  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  // Load current user's profile
  private loadCurrentUserProfile(): void {
    const currentUser = this.authService.currentUserValue;
    if (currentUser) {
      this.getPatientProfile(currentUser.id).subscribe(profile => {
        this.profileSubject.next(profile);
      });
    }
  }

  // Get patient profile by ID - Updated to use new organized endpoint
  getPatientProfile(patientId: string): Observable<PatientProfile | null> {
    const token = this.authService.getAuthToken();
    if (!token) {
      console.error('No authentication token found');
      return of(null);
    }

    return new Observable(observer => {
      this.http.get<any>(`${this.apiUrl}/${patientId}`, { headers: this.getAuthHeaders() })
        .subscribe({
          next: (response) => {
            console.log('✅ Patient profile loaded from backend:', response);

            // Transform backend response to PatientProfile format
            const profile: PatientProfile = {
              id: response.id || patientId,
              email: response.email || '',
              fullName: response.full_name || response.fullName || '',
              phone: response.contact_number || response.phone || '',
              dateOfBirth: response.dateOfBirth || '',
              gender: response.gender || '',
              bloodType: response.bloodType || '',
              address: response.address || '',
              city: response.city || '',
              state: response.state || '',
              zipCode: response.zipCode || '',
              country: response.country || '',
              emergencyContactName: response.emergencyContact || response.emergencyContactName || '',
              emergencyContactPhone: response.emergencyPhone || response.emergencyContactPhone || '',
              emergencyContactRelation: response.emergencyRelation || response.emergencyContactRelation || '',
              allergies: response.allergies || '',
              currentMedications: response.currentMedications || '',
              medicalHistory: response.medicalHistory || '',
              chronicConditions: response.chronicConditions || '',
              previousSurgeries: response.previousSurgeries || '',
              familyMedicalHistory: response.familyMedicalHistory || '',
              primaryCarePhysician: response.primaryCarePhysician || '',
              preferredLanguage: response.preferredLanguage || 'English',
              occupation: response.occupation || '',
              smokingStatus: response.smokingStatus || '',
              alcoholConsumption: response.alcoholConsumption || '',
              exerciseFrequency: response.exerciseFrequency || '',
              profileCompleted: response.profileCompleted || false,
              profileCompletionPercentage: response.profileCompletionPercentage || 0,
              createdAt: response.createdAt ? new Date(response.createdAt) : new Date(),
              updatedAt: response.updatedAt ? new Date(response.updatedAt) : new Date()
            };

            // Use backend-calculated completion percentage
            observer.next(profile);
            observer.complete();
          },
          error: (error) => {
            console.error('❌ Error loading patient profile from backend:', error);
            observer.next(null);
            observer.complete();
          }
        });
    });
  }

  // NEW: Get patient data directly from patient table (for doctors/admins)
  getPatientDataById(patientId: string): Observable<PatientProfile | null> {
    const token = this.authService.getAuthToken();
    if (!token) {
      console.error('No authentication token found');
      return of(null);
    }

    // Use the doctor endpoint to fetch patient data
    return new Observable(observer => {
      this.http.get<any>(`http://localhost:3000/api/doctor/patients/${patientId}`, { 
        headers: this.getAuthHeaders() 
      })
        .subscribe({
          next: (response) => {
            console.log('✅ Patient data loaded from backend:', response);

            // Transform backend response to PatientProfile format
            const profile: PatientProfile = {
              id: response.id || patientId,
              email: response.email || '',
              fullName: response.full_name || response.fullName || response.name || '',
              phone: response.contact_number || response.phone || '',
              dateOfBirth: response.dateOfBirth || '',
              gender: response.gender || '',
              bloodType: response.bloodType || '',
              address: response.address || '',
              city: response.city || '',
              state: response.state || '',
              zipCode: response.zipCode || '',
              country: response.country || '',
              emergencyContactName: response.emergencyContact || response.emergencyContactName || '',
              emergencyContactPhone: response.emergencyPhone || response.emergencyContactPhone || '',
              emergencyContactRelation: response.emergencyRelation || response.emergencyContactRelation || '',
              allergies: response.allergies || '',
              currentMedications: response.currentMedications || '',
              medicalHistory: response.medicalHistory || '',
              chronicConditions: response.chronicConditions || '',
              previousSurgeries: response.previousSurgeries || '',
              familyMedicalHistory: response.familyMedicalHistory || '',
              primaryCarePhysician: response.primaryCarePhysician || '',
              preferredLanguage: response.preferredLanguage || 'English',
              occupation: response.occupation || '',
              smokingStatus: response.smokingStatus || '',
              alcoholConsumption: response.alcoholConsumption || '',
              exerciseFrequency: response.exerciseFrequency || '',
              profileCompleted: response.profileCompleted || false,
              profileCompletionPercentage: response.profileCompletionPercentage || 0,
              createdAt: response.createdAt ? new Date(response.createdAt) : new Date(),
              updatedAt: response.updatedAt ? new Date(response.updatedAt) : new Date()
            };

            observer.next(profile);
            observer.complete();
          },
          error: (error) => {
            console.error('❌ Error loading patient data from backend:', error);
            observer.next(null);
            observer.complete();
          }
        });
    });
  }

  // Create or update patient profile - Updated to use new organized endpoint
  savePatientProfile(profileData: any): Observable<PatientProfile> {
    const currentUser = this.authService.currentUserValue;
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    const token = this.authService.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    // Forward all fields as-is
    const backendData = { ...profileData };

    console.log('📝 Sending patient profile update to backend:', backendData);

    return new Observable(observer => {
      this.http.put<any>(`${this.apiUrl}/${currentUser.id}`, backendData, { headers: this.getAuthHeaders() })
        .subscribe({
          next: (response) => {
            console.log('✅ Patient profile updated in backend:', response);

            // Transform backend response back to PatientProfile format
            const updatedProfile: PatientProfile = {
              id: currentUser.id,
              email: currentUser.email,
              fullName: response.full_name || response.fullName || profileData.fullName || '',
              phone: response.contact_number || response.phone || profileData.phone || '',
              dateOfBirth: response.dateOfBirth || profileData.dateOfBirth || '',
              gender: response.gender || profileData.gender || '',
              bloodType: response.bloodType || profileData.bloodType || '',
              address: response.address || profileData.address || '',
              city: response.city || profileData.city || '',
              state: response.state || profileData.state || '',
              zipCode: response.zipCode || profileData.zipCode || '',
              country: response.country || profileData.country || '',
              emergencyContactName: response.emergencyContact || response.emergencyContactName || profileData.emergencyContactName || '',
              emergencyContactPhone: response.emergencyPhone || response.emergencyContactPhone || profileData.emergencyContactPhone || '',
              emergencyContactRelation: response.emergencyRelation || response.emergencyContactRelation || profileData.emergencyContactRelation || '',
              allergies: response.allergies || profileData.allergies || '',
              currentMedications: response.currentMedications || profileData.currentMedications || '',
              medicalHistory: response.medicalHistory || profileData.medicalHistory || '',
              chronicConditions: response.chronicConditions || profileData.chronicConditions || '',
              previousSurgeries: response.previousSurgeries || profileData.previousSurgeries || '',
              familyMedicalHistory: response.familyMedicalHistory || profileData.familyMedicalHistory || '',
              primaryCarePhysician: response.primaryCarePhysician || profileData.primaryCarePhysician || '',
              preferredLanguage: response.preferredLanguage || profileData.preferredLanguage || 'English',
              occupation: response.occupation || profileData.occupation || '',
              smokingStatus: response.smokingStatus || profileData.smokingStatus || '',
              alcoholConsumption: response.alcoholConsumption || profileData.alcoholConsumption || '',
              exerciseFrequency: response.exerciseFrequency || profileData.exerciseFrequency || '',
              profileCompleted: response.profileCompleted || false,
              profileCompletionPercentage: response.profileCompletionPercentage || 0,
              createdAt: response.createdAt ? new Date(response.createdAt) : new Date(),
              updatedAt: response.updatedAt ? new Date(response.updatedAt) : new Date()
            };

            // Update the profile subject
            this.profileSubject.next(updatedProfile);
            this.updateCurrentUserWithProfile(updatedProfile);

            observer.next(updatedProfile);
            observer.complete();
          },
          error: (error) => {
            console.error('❌ Error updating patient profile in backend:', error);
            observer.error(error);
          }
        });
    });
  }

  private updateCurrentUserWithProfile(profile: PatientProfile): void {
    const currentUser = this.authService.currentUserValue;
    if (currentUser) {
      // Update the current user with profile information
      const updatedUser = { ...currentUser, name: profile.fullName };
      this.authService.updateCurrentUser(updatedUser);
    }
  }

  public calculateCompletionPercentage(profile: PatientProfile): number {
    const requiredFields = [
      'fullName',
      'phone',
      'dateOfBirth',
      'gender',
      'address',
      'city',
      'state',
      'zipCode',
      'country',
      'emergencyContactName',
      'emergencyContactPhone',
      'emergencyContactRelation'
    ];

    const optionalFields = [
      'bloodType',
      'allergies',
      'currentMedications',
      'medicalHistory',
      'chronicConditions',
      'previousSurgeries',
      'familyMedicalHistory',
      'primaryCarePhysician',
      'preferredLanguage',
      'occupation',
      'smokingStatus',
      'alcoholConsumption',
      'exerciseFrequency'
    ];

    let completedFields = 0;
    const totalFields = requiredFields.length + optionalFields.length;

    // Check required fields (weighted more heavily)
    requiredFields.forEach(field => {
      const value = profile[field as keyof PatientProfile];
      if (value && value.toString().trim() !== '' && !this.isDefaultValue(value.toString())) {
        completedFields += 2; // Required fields count double
      }
    });

    // Check optional fields
    optionalFields.forEach(field => {
      const value = profile[field as keyof PatientProfile];
      if (value && value.toString().trim() !== '' && !this.isDefaultValue(value.toString())) {
        completedFields += 1;
      }
    });

    const percentage = Math.round((completedFields / (requiredFields.length * 2 + optionalFields.length)) * 100);
    return Math.min(percentage, 100);
  }

  private isDefaultValue(value: string): boolean {
    const defaultValues = ['', 'Select...', 'Choose...', 'N/A', 'None'];
    return defaultValues.includes(value.trim());
  }

  isProfileCompleteForBooking(): Observable<boolean> {
    return new Observable(observer => {
      this.profile$.subscribe(profile => {
        if (!profile) {
          observer.next(false);
          observer.complete();
          return;
        }

        const requiredFields = ['fullName', 'phone', 'dateOfBirth', 'gender'];
        const isComplete = requiredFields.every(field => {
          const value = profile[field as keyof PatientProfile];
          return value && value.toString().trim() !== '' && !this.isDefaultValue(value.toString());
        });

        observer.next(isComplete);
        observer.complete();
      });
    });
  }

  getProfileCompletionStatus(): Observable<{completed: boolean, percentage: number, missingFields: string[]}> {
    return new Observable(observer => {
      this.profile$.subscribe(profile => {
        if (!profile) {
          observer.next({ completed: false, percentage: 0, missingFields: [] });
          observer.complete();
          return;
        }

        const percentage = this.calculateCompletionPercentage(profile);
        const missingFields = this.getMissingRequiredFields(profile);
        const completed = percentage >= 80 && missingFields.length === 0;

        observer.next({ completed, percentage, missingFields });
        observer.complete();
      });
    });
  }

  private getMissingRequiredFields(profile: PatientProfile): string[] {
    const requiredFields = [
      { key: 'fullName', label: 'Full Name' },
      { key: 'phone', label: 'Phone Number' },
      { key: 'dateOfBirth', label: 'Date of Birth' },
      { key: 'gender', label: 'Gender' },
      { key: 'address', label: 'Address' },
      { key: 'city', label: 'City' },
      { key: 'state', label: 'State' },
      { key: 'zipCode', label: 'ZIP Code' },
      { key: 'country', label: 'Country' },
      { key: 'emergencyContactName', label: 'Emergency Contact Name' },
      { key: 'emergencyContactPhone', label: 'Emergency Contact Phone' },
      { key: 'emergencyContactRelation', label: 'Emergency Contact Relation' }
    ];

    const missingFields: string[] = [];

    requiredFields.forEach(field => {
      const value = profile[field.key as keyof PatientProfile];
      if (!value || value.toString().trim() === '' || this.isDefaultValue(value.toString())) {
        missingFields.push(field.label);
      }
    });

    return missingFields;
  }

  createEmptyProfile(): PatientProfile {
    return {
      id: '',
      email: '',
      fullName: '',
      phone: '',
      dateOfBirth: '',
      gender: '',
      bloodType: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyContactRelation: '',
      allergies: '',
      currentMedications: '',
      medicalHistory: '',
      chronicConditions: '',
      previousSurgeries: '',
      familyMedicalHistory: '',
      primaryCarePhysician: '',
      preferredLanguage: 'English',
      occupation: '',
      smokingStatus: '',
      alcoholConsumption: '',
      exerciseFrequency: '',
      profileCompleted: false,
      profileCompletionPercentage: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  clearProfile(): void {
    this.profileSubject.next(null);
  }

  getPatientById(patientId: string): Observable<PatientProfile | null> {
    return this.getPatientProfile(patientId);
  }

  // Upload patient profile image
  uploadProfileImage(patientId: string, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('profileImage', file);
    const token = this.authService.getAuthToken();
    return this.http.post(`${this.apiUrl}/profile-image/${patientId}`, formData, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  // Fetch patient profile image (returns blob)
  getProfileImage(patientId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/profile-image/${patientId}`, { responseType: 'blob' });
  }
}
