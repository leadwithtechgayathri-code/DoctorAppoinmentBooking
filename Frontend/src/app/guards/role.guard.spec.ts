import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { RoleGuard } from './role.guard';
import { AuthService } from '../core/services/auth.service';
import { of } from 'rxjs';
import { UserRole } from '../core/models/user.model';

describe('RoleGuard', () => {
  let guard: RoleGuard;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getCurrentUser']);

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [
        RoleGuard,
        { provide: AuthService, useValue: authServiceSpy }
      ]
    });

    guard = TestBed.inject(RoleGuard);
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  it('should allow access for admin role', () => {
    const mockUser = { id: '1', email: 'admin@test.com', name: 'Admin', role: UserRole.ADMIN };
    authService.getCurrentUser.and.returnValue(of(mockUser));

    const route = { data: { expectedRole: UserRole.ADMIN } } as any;

    const result = guard.canActivate(route, null!);
    if (typeof result === 'object' && 'subscribe' in result) {
      result.subscribe((value: boolean | any) => {
        expect(value).toBe(true);
      });
    } else {
      expect(result).toBe(true);
    }
  });

  it('should deny access for wrong role', () => {
    const mockUser = { id: '1', email: 'patient@test.com', name: 'Patient', role: UserRole.PATIENT };
    authService.getCurrentUser.and.returnValue(of(mockUser));

    const route = { data: { expectedRole: UserRole.ADMIN } } as any;

    const result = guard.canActivate(route, null!);
    if (typeof result === 'object' && 'subscribe' in result) {
      result.subscribe((value: boolean | any) => {
        // When wrong role, guard should redirect to user dashboard
        expect(value).toBeInstanceOf(Object);
      });
    } else {
      expect(result).toBeInstanceOf(Object);
    }
  });

  it('should redirect to login when no user', () => {
    authService.getCurrentUser.and.returnValue(of(null));

    const route = { data: { expectedRole: UserRole.ADMIN } } as any;

    const result = guard.canActivate(route, null!);
    if (typeof result === 'object' && 'subscribe' in result) {
      result.subscribe((value: boolean | any) => {
        // When no user, guard should redirect to login
        expect(value).toBeInstanceOf(Object);
      });
    } else {
      expect(result).toBeInstanceOf(Object);
    }
  });
});
