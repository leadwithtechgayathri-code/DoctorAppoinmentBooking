import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { PatientProfileService } from '../core/services/patient-profile.service';

@Injectable({
  providedIn: 'root'
})
export class ProfileCompletionGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private patientProfileService: PatientProfileService,
    private router: Router
  ) {}

  canActivate(): Observable<boolean> {
    const currentUser = this.authService.currentUserValue;

    if (!currentUser) {
      this.router.navigate(['/login']);
      return new Observable(observer => observer.next(false));
    }

    // Only check for PATIENT role
    if (currentUser.role !== 'PATIENT') {
      return new Observable(observer => observer.next(true));
    }

    return this.patientProfileService.getPatientProfile(currentUser.id).pipe(
      map(profile => {
        if (!profile) {
          // No profile exists, redirect to profile completion
          this.router.navigate(['/patient/profile']);
          return false;
        }

        // Check if profile is complete (at least 50% filled)
        const isComplete = profile.profileCompletionPercentage >= 50;

        if (!isComplete) {
          // Profile incomplete, redirect to profile completion
          this.router.navigate(['/patient/profile']);
          return false;
        }

        return true;
      })
    );
  }
}
