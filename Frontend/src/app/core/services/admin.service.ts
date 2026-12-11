import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';
import { Observable, of, throwError } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { UserRole } from '../models/user.model';
import { HttpHeaders, HttpClient } from '@angular/common/http';
import { catchError, tap } from 'rxjs/operators';

interface AdminUser {
  id: string;
  email: string;
  password: string;
  role: string;
  name: string;
  createdAt: string;
  isActive: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly ADMIN_USERS_KEY = 'adminUsers';
  // Updated to use new organized backend endpoints
  private readonly apiUrl = 'http://localhost:3000/api/admin';

  constructor(private authService: AuthService, private http: HttpClient) {
    // Admin accounts live only in the backend database. Older builds kept a
    // hard-coded admin account (with password) in localStorage; remove it.
    try { localStorage.removeItem(this.ADMIN_USERS_KEY); } catch { /* storage unavailable */ }
  }

  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  private isAuthorized(): Observable<boolean> {
    return this.authService.hasRole(UserRole.ADMIN);
  }

  // Helper method to get authentication headers
  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  // Create a new doctor account - Updated to use new organized endpoint
  createDoctorAccount(email: string, password: string, name: string): Observable<{ success: boolean, message: string }> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        const doctorData = {
          email,
          password,
          name,
          role: 'DOCTOR'
        };

        return this.http.post<{ success: boolean, message: string }>(`${this.apiUrl}/doctors`, doctorData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Doctor account created:', response)),
          catchError(error => {
            console.error('❌ Error creating doctor account:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to create doctor account'));
          })
        );
      })
    );
  }

  // Create a new patient account - Updated to use new organized endpoint
  createPatientAccount(email: string, password: string, name: string): Observable<{ success: boolean, message: string }> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        const patientData = {
          email,
          password,
          name,
          role: 'PATIENT'
        };

        return this.http.post<{ success: boolean, message: string }>(`${this.apiUrl}/patients`, patientData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Patient account created:', response)),
          catchError(error => {
            console.error('❌ Error creating patient account:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to create patient account'));
          })
        );
      })
    );
  }

  // Change admin password - Updated to use new organized endpoint
  changeAdminPassword(currentPassword: string, newPassword: string): Observable<{ success: boolean, message: string }> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        const passwordData = {
          currentPassword,
          newPassword
        };

        return this.http.put<{ success: boolean, message: string }>(`${this.apiUrl}/change-password`, passwordData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Admin password changed:', response)),
          catchError(error => {
            console.error('❌ Error changing admin password:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to change password'));
          })
        );
      })
    );
  }

  // Get all users - Updated to use new organized endpoint
  getAllUsers(): Observable<AdminUser[]> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<AdminUser[]>(`${this.apiUrl}/users`, { headers: this.getAuthHeaders() }).pipe(
          tap(users => console.log('✅ Retrieved all users:', users.length)),
          catchError(error => {
            console.error('❌ Error getting all users:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get users'));
          })
        );
      })
    );
  }

  // Update user status - Updated to use new organized endpoint
  updateUserStatus(userId: string, isActive: boolean): Observable<{ success: boolean, message: string }> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        const statusData = { isActive };

        return this.http.put<{ success: boolean, message: string }>(`${this.apiUrl}/users/${userId}/status`, statusData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ User status updated:', response)),
          catchError(error => {
            console.error('❌ Error updating user status:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to update user status'));
          })
        );
      })
    );
  }

  // Delete user - Updated to use new organized endpoint
  deleteUser(userId: string): Observable<{ success: boolean, message: string }> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.delete<{ success: boolean, message: string }>(`${this.apiUrl}/users/${userId}`, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ User deleted:', response)),
          catchError(error => {
            console.error('❌ Error deleting user:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to delete user'));
          })
        );
      })
    );
  }

  // Get user statistics - Updated to use new organized endpoint
  getUserStatistics(): Observable<{ total: number, admins: number, doctors: number, patients: number, active: number }> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<{ total: number, admins: number, doctors: number, patients: number, active: number }>(`${this.apiUrl}/statistics`, { headers: this.getAuthHeaders() }).pipe(
          tap(stats => console.log('✅ Retrieved user statistics:', stats)),
          catchError(error => {
            console.error('❌ Error getting user statistics:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get statistics'));
          })
        );
      })
    );
  }

  // Clear all data - Updated to use new organized endpoint
  clearAllData(): Observable<{ success: boolean, message: string }> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.delete<{ success: boolean, message: string }>(`${this.apiUrl}/clear-data`, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ All data cleared:', response)),
          catchError(error => {
            console.error('❌ Error clearing all data:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to clear data'));
          })
        );
      })
    );
  }

  // Get all patients - Updated to use new organized endpoint
  getAllPatients(): Observable<any[]> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<any[]>(`${this.apiUrl}/patients`, { headers: this.getAuthHeaders() }).pipe(
          tap(patients => console.log('✅ Retrieved all patients:', patients.length)),
          catchError(error => {
            console.error('❌ Error getting all patients:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get patients'));
          })
        );
      })
    );
  }

  /**
   * Reset a doctor's or patient's password. Returns a one-time temporary
   * password for the admin to pass on; the user must change it at next login.
   */
  resetUserPassword(userId: string): Observable<{ temporaryPassword: string; user: { name: string; email: string } }> {
    return this.http.post<{ temporaryPassword: string; user: { name: string; email: string } }>(
      `${this.apiUrl}/users/${encodeURIComponent(userId)}/reset-password`, {}, { headers: this.getAuthHeaders() }
    ).pipe(
      catchError(error => throwError(() => new Error(error.error?.message || 'Failed to reset password')))
    );
  }

  /** Shared UI flow for the admin screens: confirm, reset, show the temporary password once. */
  confirmAndResetPassword(userId: string, displayName: string): void {
    if (!confirm(`Reset the password for ${displayName}?\n\nThey will be signed out and must set a new password at their next login.`)) {
      return;
    }
    this.resetUserPassword(userId).subscribe({
      next: (res) => alert(
        `Temporary password for ${res.user.name} (${res.user.email}):\n\n${res.temporaryPassword}\n\n` +
        `Give it to them securely. It is shown only once; they must change it when they log in.`
      ),
      error: (err: Error) => alert(`Could not reset the password: ${err.message}`)
    });
  }

  // Delete patient - Updated to use new organized endpoint
  deletePatient(patientId: string): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.delete<any>(`${this.apiUrl}/patients/${patientId}`, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Patient deleted:', response)),
          catchError(error => {
            console.error('❌ Error deleting patient:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to delete patient'));
          })
        );
      })
    );
  }

  // Get patient by ID - Updated to use new organized endpoint
  getPatientById(patientId: string): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<any>(`${this.apiUrl}/patients/${patientId}`, { headers: this.getAuthHeaders() }).pipe(
          tap(patient => console.log('✅ Retrieved patient:', patient)),
          catchError(error => {
            console.error('❌ Error getting patient:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get patient'));
          })
        );
      })
    );
  }

  // Update patient status - Updated to use new organized endpoint
  updatePatientStatus(patientId: string, status: string): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        const statusData = { status };

        return this.http.put<any>(`${this.apiUrl}/patients/${patientId}/status`, statusData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Patient status updated:', response)),
          catchError(error => {
            console.error('❌ Error updating patient status:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to update patient status'));
          })
        );
      })
    );
  }

  // Send message to patient - Updated to use new organized endpoint
  sendMessageToPatient(patientId: string, messageData: any): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.post<any>(`${this.apiUrl}/patients/${patientId}/messages`, messageData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Message sent to patient:', response)),
          catchError(error => {
            console.error('❌ Error sending message to patient:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to send message'));
          })
        );
      })
    );
  }

  // Get all doctors - Updated to use new organized endpoint
  getAllDoctors(): Observable<any[]> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<any[]>(`${this.apiUrl}/doctors`, { headers: this.getAuthHeaders() }).pipe(
          tap(doctors => console.log('✅ Retrieved all doctors:', doctors.length)),
          catchError(error => {
            console.error('❌ Error getting all doctors:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get doctors'));
          })
        );
      })
    );
  }

  // Create doctor - Updated to use new organized endpoint
  createDoctor(doctorData: any): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        console.log('📤 AdminService: Sending doctor data to backend:', {
          name: doctorData.name,
          email: doctorData.email,
          department: doctorData.department,
          gender: doctorData.gender,
          languages: doctorData.languages,
          licence_key: doctorData.licence_key,
          schedule: doctorData.schedule,
          joiningMonth: doctorData.joiningMonth,
          joiningYear: doctorData.joiningYear
        });

        return this.http.post<any>(`${this.apiUrl}/doctors`, doctorData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Doctor created:', response)),
          catchError(error => {
            console.error('❌ Error creating doctor:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to create doctor'));
          })
        );
      })
    );
  }

  // Get doctor by ID - Updated to use new organized endpoint
  getDoctorById(doctorId: string): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<any>(`${this.apiUrl}/doctors/${doctorId}`, { headers: this.getAuthHeaders() }).pipe(
          tap(doctor => console.log('✅ Retrieved doctor:', doctor)),
          catchError(error => {
            console.error('❌ Error getting doctor:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get doctor'));
          })
        );
      })
    );
  }

  // Update doctor - Updated to use new organized endpoint
  updateDoctor(doctorId: string, doctorData: any): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.put<any>(`${this.apiUrl}/doctors/${doctorId}`, doctorData, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Doctor updated:', response)),
          catchError(error => {
            console.error('❌ Error updating doctor:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to update doctor'));
          })
        );
      })
    );
  }

  // Delete doctor - Updated to use new organized endpoint
  deleteDoctor(doctorId: string): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.delete<any>(`${this.apiUrl}/doctors/${doctorId}`, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Doctor deleted:', response)),
          catchError(error => {
            console.error('❌ Error deleting doctor:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to delete doctor'));
          })
        );
      })
    );
  }

  // Get doctor profile image - Updated to use new organized endpoint
  getDoctorProfileImage(doctorId: string): Observable<any> {
    return this.isAuthorized().pipe(
      switchMap(isAuthorized => {
        if (!isAuthorized) {
          return throwError(() => new Error('Unauthorized access'));
        }

        return this.http.get<any>(`${this.apiUrl}/doctors/${doctorId}/profile-image`, { headers: this.getAuthHeaders() }).pipe(
          tap(response => console.log('✅ Retrieved doctor profile image:', response)),
          catchError(error => {
            console.error('❌ Error getting doctor profile image:', error);
            return throwError(() => new Error(error.error?.message || 'Failed to get profile image'));
          })
        );
      })
    );
  }

  // Get doctor's weekly schedule for current week (Sunday to Saturday)
  getDoctorWeeklySchedule(doctorId: string): Observable<any> {
    const startDate = this.getCurrentWeekSunday();
    return this.http.get<any>(`http://localhost:3000/api/doctor/weekly-schedule`, {
      params: { doctorId, startDate },
      headers: this.getAuthHeaders()
    }).pipe(
      tap(schedule => console.log('✅ Weekly schedule fetched:', schedule)),
      catchError(error => {
        console.error('❌ Error fetching weekly schedule:', error);
        return throwError(() => new Error(error.error?.message || 'Failed to fetch weekly schedule'));
      })
    );
  }

  // Get current week Sunday date
  private getCurrentWeekSunday(): string {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - dayOfWeek);
    // Format as YYYY-MM-DD
    return sunday.toISOString().split('T')[0];
  }
}
