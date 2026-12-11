import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { Observable } from 'rxjs';
import { map, filter, take } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    // Wait for user restoration before deciding
    return this.authService.getCurrentUser().pipe(
      filter(user => user !== undefined), // Wait until user is loaded (could be null or object)
      take(1),
      map((user) => {
        if (user) {
          return true;
        } else {
          // Clear any stale data
          this.authService.clearAuthData();
          // Store the attempted URL for redirecting after login
          const returnUrl = state.url;
          return this.router.createUrlTree(['/login'], {
            queryParams: { returnUrl: returnUrl }
          });
        }
      })
    );
  }
}
