import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { LoginGuard } from './login.guard';
import { AuthService } from '../core/services/auth.service';
import { of } from 'rxjs';

describe('LoginGuard', () => {
  let guard: LoginGuard;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['isAuthenticated']);

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [
        LoginGuard,
        { provide: AuthService, useValue: authServiceSpy }
      ]
    });

    guard = TestBed.inject(LoginGuard);
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  it('should allow access to login page', () => {
    authService.isAuthenticated.and.returnValue(of(true));

    const result = guard.canActivate(null!, null!);
    if (typeof result === 'object' && 'subscribe' in result) {
      result.subscribe((value: boolean | any) => {
        expect(value).toBe(true);
      });
    } else {
      expect(result).toBe(true);
    }
  });

  it('should allow access when not authenticated', () => {
    authService.isAuthenticated.and.returnValue(of(false));

    const result = guard.canActivate(null!, null!);
    if (typeof result === 'object' && 'subscribe' in result) {
      result.subscribe((value: boolean | any) => {
        expect(value).toBe(true);
      });
    } else {
      expect(result).toBe(true);
    }
  });
});
