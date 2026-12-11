import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

const matchPasswords = (group: AbstractControl): ValidationErrors | null =>
  group.get('newPassword')?.value === group.get('confirmPassword')?.value ? null : { mismatch: true };

/**
 * Change your own password. Users who logged in with a temporary password
 * (after an admin reset) are sent here and can't use the app until they finish.
 */
@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <h1 class="text-2xl font-bold text-teal-700 mb-1">Change password</h1>
        <p class="text-sm text-gray-600 mb-6" *ngIf="mustChange">
          You signed in with a temporary password. Choose a new password to continue.
        </p>
        <p class="text-sm text-gray-600 mb-6" *ngIf="!mustChange">
          Enter your current password and choose a new one.
        </p>

        <div *ngIf="error" class="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700" role="alert">
          {{ error }}
        </div>
        <div *ngIf="success" class="mb-4 rounded-md bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700" role="status">
          Password changed. Taking you to your dashboard…
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="space-y-4">
          <div>
            <label for="currentPassword" class="block text-sm font-medium text-gray-700 mb-1">
              {{ mustChange ? 'Temporary password' : 'Current password' }}
            </label>
            <input id="currentPassword" type="password" formControlName="currentPassword" autocomplete="current-password"
                   class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
          </div>
          <div>
            <label for="newPassword" class="block text-sm font-medium text-gray-700 mb-1">New password</label>
            <input id="newPassword" type="password" formControlName="newPassword" autocomplete="new-password"
                   class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
            <p class="mt-1 text-xs text-gray-500">At least 8 characters.</p>
          </div>
          <div>
            <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-1">Confirm new password</label>
            <input id="confirmPassword" type="password" formControlName="confirmPassword" autocomplete="new-password"
                   class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
            <p *ngIf="form.hasError('mismatch') && form.get('confirmPassword')?.touched" class="mt-1 text-xs text-red-600">
              Passwords don't match.
            </p>
          </div>

          <button type="submit" [disabled]="form.invalid || saving"
                  class="w-full py-2.5 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50">
            {{ saving ? 'Saving…' : 'Change password' }}
          </button>
          <button type="button" (click)="logout()" class="w-full py-2 text-sm text-gray-600 hover:text-gray-800">
            Log out instead
          </button>
        </form>
      </div>
    </div>
  `
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  mustChange = !!this.auth.currentUserValue?.mustChangePassword;
  saving = false;
  success = false;
  error = '';

  form = this.fb.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  }, { validators: matchPasswords });

  submit(): void {
    if (this.form.invalid) return;
    this.saving = true;
    this.error = '';
    const { currentPassword, newPassword } = this.form.value;
    this.auth.changePassword(currentPassword!, newPassword!).subscribe({
      next: (user) => {
        this.success = true;
        setTimeout(() => this.auth.redirectBasedOnRole(user.role), 1200);
      },
      error: (err: Error) => {
        this.error = err.message;
        this.saving = false;
      }
    });
  }

  logout(): void {
    this.auth.logout();
  }
}
