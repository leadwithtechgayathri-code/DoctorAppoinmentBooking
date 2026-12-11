import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule,RouterLink]
})
export class RegisterComponent {
  registerForm: FormGroup;
  submitted = false;
  showPassword = false;
  showConfirmPassword = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.registerForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      role: ['patient', Validators.required] // Default to patient
    }, {
      validator: this.passwordMatchValidator
    });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');

    if (password?.value !== confirmPassword?.value) {
      confirmPassword?.setErrors({ mismatch: true });
    } else {
      confirmPassword?.setErrors(null);
    }
    return null;
  }

  onSubmit() {
    this.submitted = true;

    if (this.registerForm.invalid) {
      return;
    }

    console.log('🌐 Frontend: Starting registration with backend...');

    // Prepare registration data for backend
    const role = this.registerForm.value.role.toUpperCase();
    const name = this.registerForm.value.email.split('@')[0]; // Use email prefix as name

    const registrationData = {
      name: name,
      email: this.registerForm.value.email,
      password: this.registerForm.value.password,
      role: role, // Use selected role
      full_name: name
    };

    // Add role-specific data based on selected role
    if (role === 'PATIENT') {
      Object.assign(registrationData, {
        gender: 'Not specified',
        dateOfBirth: '1990-01-01',
        address: 'To be filled',
        city: 'To be filled',
        state: 'To be filled',
        country: 'To be filled',
        zipCode: '00000',
        phone: '+1-000-0000',
        contact_number: '+1-000-0000',
        emergencyContact: 'To be filled',
        emergencyPhone: '+1-000-0000',
        emergencyRelation: 'Family',
        occupation: 'To be filled',
        preferredLanguage: 'English',
        bloodType: 'O+',
        allergies: 'None',
        chronicConditions: 'None',
        currentMedications: 'None',
        previousSurgeries: 'None',
        familyMedicalHistory: 'None',
        primaryCarePhysician: 'To be filled',
        medicalHistory: 'To be filled',
        alcoholConsumption: 'Never',
        smokingStatus: 'Non-smoker',
        exerciseFrequency: 'Occasional'
      });
    } else if (role === 'DOCTOR') {
      Object.assign(registrationData, {
        qualification: 'To be filled',
        experience: 0,
        contact_number: '+1-000-0000',
        department: 'To be filled',
        gender: 'Not specified',
        joiningMonth: new Date().getMonth() + 1,
        joiningYear: new Date().getFullYear(),
        languages: 'English',
        licence_key: 'To be filled',
        schedule: 'To be filled'
      });
    }

    console.log('📝 Registration data prepared:', {
      email: registrationData.email,
      role: registrationData.role,
      hasPassword: !!registrationData.password
    });

    // Call backend registration API
    this.authService.register(registrationData).subscribe({
      next: (user) => {
        console.log('✅ Backend registration successful:', user);

        // Store the current user's email for account creation
        localStorage.setItem('registerEmail', user.email);
        localStorage.setItem('registerUserId', user.id);

        // Set registration success flag for account creation page
        sessionStorage.setItem('registrationSuccess', 'true');
        console.log('Registration success flag set');

        // Auto-login the user after registration
        this.authService.login({
          email: user.email,
          password: this.registerForm.value.password
        }).subscribe({
          next: (loginUser) => {
            console.log('✅ User auto-logged in after registration:', loginUser);
            this.router.navigate(['/account-creation']).then(success => {
              console.log('Navigation to account creation result:', success);
            }).catch(error => {
              console.error('Navigation to account creation error:', error);
            });
          },
          error: (loginError) => {
            console.error('❌ Auto-login failed:', loginError);
            alert('Registration successful! Please login manually to continue.');
            this.router.navigate(['/login']);
          }
        });
      },
      error: (error) => {
        console.error('❌ Backend registration failed:', error);
        let errorMessage = 'Registration failed. Please try again.';

        if (error.message) {
          errorMessage = error.message;
        } else if (error.status === 409) {
          errorMessage = 'User already exists with this email.';
        } else if (error.status === 400) {
          errorMessage = 'Invalid registration data.';
        }

        alert(errorMessage);
      }
    });
  }

  goBack() {
    this.router.navigate(['/login']);
  }
}
