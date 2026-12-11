import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

/**
 * Reacts to two backend answers on any request:
 *  - SESSION_ENDED (401): the session was ended (logout elsewhere, admin ended it,
 *    password reset) -> clear the local login and go to the login page.
 *  - PASSWORD_CHANGE_REQUIRED (403): the user has a temporary password
 *    -> go to the change-password page.
 */
@Injectable()
export class AuthErrorInterceptor implements HttpInterceptor {
  private router = inject(Router);
  private auth = inject(AuthService);

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        const code = error?.error?.code;
        if (error.status === 401 && code === 'SESSION_ENDED') {
          this.auth.clearAuthData();
          if (!this.router.url.startsWith('/login')) {
            this.router.navigate(['/login'], { queryParams: { reason: 'session-ended' } });
          }
        } else if (error.status === 403 && code === 'PASSWORD_CHANGE_REQUIRED') {
          if (!this.router.url.startsWith('/change-password')) {
            this.router.navigate(['/change-password']);
          }
        }
        return throwError(() => error);
      })
    );
  }
}
