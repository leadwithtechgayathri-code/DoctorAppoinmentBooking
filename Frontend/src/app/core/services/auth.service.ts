import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError, timer, fromEvent } from 'rxjs';
import { map, catchError, tap, take, switchMap } from 'rxjs/operators';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { User, UserRole } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService implements OnDestroy {
  getToken() {
    // Return the token from localStorage using the defined key
    return localStorage.getItem(this.AUTH_TOKEN_KEY);
  }
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private readonly AUTH_TOKEN_KEY = 'authToken';
  private readonly CURRENT_USER_KEY = 'currentUser';
  private readonly TOKEN_EXPIRY_KEY = 'tokenExpiry';
  private readonly LAST_ACTIVITY_KEY = 'lastActivity';
  private readonly SESSION_TIMEOUT = 60 * 60 * 1000;

  // Multi-tab session management
  private readonly TAB_SESSION_KEY = 'tabSession';
  private readonly ACTIVE_SESSIONS_KEY = 'activeSessions';
  private readonly SESSION_TIMESTAMP_KEY = 'sessionTimestamp';
  private readonly tabId: string;

  private tokenCheckInterval: any;
  private activityTimeout: any;
  private storageListener: any;

  // Backend API URL - Updated to use new organized endpoints
  private readonly API_URL = 'http://localhost:3000/api';

  constructor(
    private router: Router,
    private ngZone: NgZone,
    private http: HttpClient
  ) {
    // Generate unique tab ID for this instance
    this.tabId = this.generateTabId();
    console.log('AuthService initialized with tab ID:', this.tabId);

    this.initializeUser();
    this.setupTokenExpiryCheck();
    this.setupActivityListener();
    this.setupStorageListener();
  }

  private generateTabId(): string {
    return `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private setupStorageListener(): void {
    // Listen for storage changes from other tabs
    this.storageListener = fromEvent(window, 'storage').subscribe((event: any) => {
      if (event.key === this.TAB_SESSION_KEY) {
        // Another tab updated session data, check if it affects this tab
        this.checkTabSession();
      }
    });
  }

  private checkTabSession(): void {
    const tabSessions = this.getTabSessions();
    const currentSession = tabSessions[this.tabId];

    if (!currentSession && this.currentUserValue) {
      // This tab's session was removed by another tab
      console.log('Tab session removed, logging out');
      this.clearAuthData();
      this.currentUserSubject.next(null);
    } else if (currentSession && (!this.currentUserValue || this.currentUserValue.email !== currentSession.email)) {
      // This tab's session was updated by another tab
      console.log('Tab session updated, refreshing user');
      this.loadUserFromSession(currentSession);
    }
  }

  private getTabSessions(): Record<string, { email: string; role: UserRole; timestamp: number } | null> {
    const sessions = localStorage.getItem(this.TAB_SESSION_KEY);
    return sessions ? JSON.parse(sessions) : {};
  }

  private setTabSession(user: User): void {
    const tabSessions = this.getTabSessions();
    tabSessions[this.tabId] = {
      email: user.email,
      role: user.role,
      timestamp: Date.now()
    };
    localStorage.setItem(this.TAB_SESSION_KEY, JSON.stringify(tabSessions));
  }

  private removeTabSession(): void {
    const tabSessions = this.getTabSessions();
    delete tabSessions[this.tabId];
    localStorage.setItem(this.TAB_SESSION_KEY, JSON.stringify(tabSessions));
  }

  private cleanupOldTabSessions(): void {
    const tabSessions = this.getTabSessions();
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;

    Object.keys(tabSessions).forEach(tabId => {
      const session = tabSessions[tabId];
      if (session && (now - session.timestamp) > oneHour) {
        delete tabSessions[tabId];
      }
    });

    localStorage.setItem(this.TAB_SESSION_KEY, JSON.stringify(tabSessions));
  }

  private initializeUser(): void {
    try {
      console.log('Initializing user session...');

      // First, try to load from current tab session
      const tabSessions = this.getTabSessions();
      const currentSession = tabSessions[this.tabId];

      if (currentSession) {
        console.log('Found existing tab session:', currentSession);
        this.loadUserFromSession(currentSession);
        return;
      }

      // If no tab session, try to restore from localStorage
      const userJson = localStorage.getItem(this.CURRENT_USER_KEY);
      const token = localStorage.getItem(this.AUTH_TOKEN_KEY);
      const tokenExpiry = localStorage.getItem(this.TOKEN_EXPIRY_KEY);

      console.log('Checking localStorage session:', {
        hasUser: !!userJson,
        hasToken: !!token,
        hasExpiry: !!tokenExpiry
      });

      if (!userJson) {
        console.log('No user data found in localStorage');
        this.clearAuthData();
        return;
      }

      const user = JSON.parse(userJson) as User;
      console.log('Found user in localStorage:', user);

      // Check token expiry only if we have a token expiry time
      if (tokenExpiry) {
        const expiryTime = parseInt(tokenExpiry, 10);
        if (Date.now() > expiryTime) {
          console.log('Token has expired');
          this.clearAuthData();
          return;
        }
      }

      // If we have a token, validate it, otherwise proceed (might be a refresh)
      if (token && !this.isValidToken(token, user)) {
        console.log('Invalid token for user');
        this.clearAuthData();
        return;
      }

      // Restore the session
      console.log('Restoring user session after refresh');
      this.currentUserSubject.next(user);
      this.setTabSession(user);
      this.updateLastActivity();

      // If we don't have a token, we can't restore the session properly
      if (!token) {
        console.log('No token found for restored session, clearing auth data');
        this.clearAuthData();
        return;
      }

    } catch (error) {
      console.error('Failed to initialize user from localStorage', error);
      this.clearAuthData();
    }
  }

  private setupTokenExpiryCheck(): void {
    this.ngZone.runOutsideAngular(() => {
      this.tokenCheckInterval = setInterval(() => {
        this.ngZone.run(() => {
          if (this.currentUserValue && this.isTokenExpired()) {
            this.handleSessionExpiry();
          }
        });
      }, 5 * 60 * 1000);
    });
  }

  private setupActivityListener(): void {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];

    events.forEach(event => {
      document.addEventListener(event, () => {
        if (this.currentUserValue) {
          this.updateLastActivity();
        }
      });
    });
  }

  private updateLastActivity(): void {
    localStorage.setItem(this.LAST_ACTIVITY_KEY, Date.now().toString());
  }

  private handleSessionExpiry(): void {
    console.log('Session expired, logging out user');
    this.logout();
    this.router.navigate(['/login']);
  }

  private isTokenExpired(): boolean {
    const tokenExpiry = localStorage.getItem(this.TOKEN_EXPIRY_KEY);
    if (!tokenExpiry) return false;

    const expiryTime = parseInt(tokenExpiry, 10);
    const now = Date.now();
    const timeUntilExpiry = expiryTime - now;

    console.log('Token expiry check:', {
      expiryTime,
      now,
      timeUntilExpiry,
      isExpired: timeUntilExpiry <= 0
    });

    return timeUntilExpiry <= 0;
  }

  private isValidToken(token: string, user: User): boolean {
    // Basic token validation - in a real app, you'd decode and validate the JWT
    return token.length > 0 && !!user && !!user.email;
  }

  get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  getCurrentUser(): Observable<User | null> {
    return this.currentUserSubject.asObservable();
  }

  isAuthenticated(): Observable<boolean> {
    return this.currentUserSubject.asObservable().pipe(
      map(user => {
        const isAuth = !!user;
        console.log('Authentication check:', { user: user?.email, isAuth });
        return isAuth;
      })
    );
  }

  getAuthToken(): string | null {
    return localStorage.getItem(this.AUTH_TOKEN_KEY);
  }

  private getAuthHeaders(): HttpHeaders {
    const token = this.getAuthToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  /**
   * Change the logged-in user's password. Also replaces a temporary password
   * set by an admin; the backend returns a fresh, unrestricted token.
   */
  changePassword(currentPassword: string, newPassword: string): Observable<User> {
    return this.http.post<{ user: User; token: string; message: string }>(
      `${this.API_URL}/change-password`,
      { currentPassword, newPassword },
      { headers: { Authorization: `Bearer ${this.getAuthToken() || ''}` } }
    ).pipe(
      tap(response => {
        localStorage.setItem(this.AUTH_TOKEN_KEY, response.token);
        localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(response.user));
        localStorage.setItem(this.TOKEN_EXPIRY_KEY, (Date.now() + 24 * 60 * 60 * 1000).toString());
        this.currentUserSubject.next(response.user);
      }),
      map(response => response.user),
      catchError(error => throwError(() => new Error(error.error?.message || 'Could not change password')))
    );
  }

  // Updated login method to use new organized endpoint
  login(credentials: { email: string; password: string }): Observable<User> {
    console.log('🔐 Attempting login with credentials:', { email: credentials.email });

    // Updated to use new organized endpoint
    return this.http.post<{ user: User; token: string }>(`${this.API_URL}/login`, credentials).pipe(
      tap(response => {
        console.log('✅ Login successful:', response.user);

        // Store token and user data
        localStorage.setItem(this.AUTH_TOKEN_KEY, response.token);
        localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(response.user));

        // Set token expiry (24 hours from now)
        const expiryTime = Date.now() + (24 * 60 * 60 * 1000);
        localStorage.setItem(this.TOKEN_EXPIRY_KEY, expiryTime.toString());

        // Update current user
        this.currentUserSubject.next(response.user);
        this.setTabSession(response.user);
        this.updateLastActivity();

        console.log('✅ User session established');
      }),
      map(response => response.user),
      catchError(error => {
        console.error('❌ Login failed:', error);
        return throwError(() => new Error(error.error?.message || 'Login failed'));
      })
    );
  }

  // Updated register method to use new organized endpoint
  register(userData: { name: string; email: string; password: string; role?: string; [key: string]: any }): Observable<User> {
    console.log('📝 Attempting registration with data:', { name: userData.name, email: userData.email, role: userData.role });

    // Updated to use new organized endpoint
    return this.http.post<{ user: User; token: string }>(`${this.API_URL}/register`, userData).pipe(
      tap(response => {
        console.log('✅ Registration successful:', response.user);

        // Store token and user data
        localStorage.setItem(this.AUTH_TOKEN_KEY, response.token);
        localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(response.user));

        // Set token expiry (24 hours from now)
        const expiryTime = Date.now() + (24 * 60 * 60 * 1000);
        localStorage.setItem(this.TOKEN_EXPIRY_KEY, expiryTime.toString());

        // Update current user
        this.currentUserSubject.next(response.user);
        this.setTabSession(response.user);
        this.updateLastActivity();

        console.log('✅ User session established after registration');
      }),
      map(response => response.user),
      catchError(error => {
        console.error('❌ Registration failed:', error);
        return throwError(() => new Error(error.error?.message || 'Registration failed'));
      })
    );
  }

  validateToken(): Observable<boolean> {
    const token = this.getAuthToken();
    if (!token) {
      return of(false);
    }

    // Updated to use new organized endpoint
    return this.http.get<{ valid: boolean; user?: User }>(`${this.API_URL}/validate-token`, { headers: this.getAuthHeaders() }).pipe(
      tap(response => {
        if (response.valid && response.user) {
          this.currentUserSubject.next(response.user);
          localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(response.user));
          this.updateLastActivity();
        }
      }),
      map(response => response.valid),
      catchError(() => of(false))
    );
  }

  redirectBasedOnRole(role: UserRole): void {
    console.log('🔄 Redirecting based on role:', role);

    // Check for pending booking data first
    const pendingBooking = this.checkPendingBooking();
    if (pendingBooking && role === UserRole.PATIENT) {
      console.log('📋 Found pending booking, redirecting to complete booking');
      this.router.navigate(['/user/complete-booking'], { 
        queryParams: { 
          doctorId: pendingBooking.doctorId,
          date: pendingBooking.selectedDate,
          slot: JSON.stringify(pendingBooking.selectedSlot),
          purpose: pendingBooking.bookingForm?.purpose || '',
          notes: pendingBooking.bookingForm?.notes || ''
        }
      });
      return;
    }

    switch (role) {
      case UserRole.ADMIN:
        this.router.navigate(['/admin/dashboard']);
        break;
      case UserRole.DOCTOR:
        this.router.navigate(['/doctor/dashboard']);
        break;
      case UserRole.PATIENT:
        this.router.navigate(['/user/dashboard']);
        break;
      default:
        console.warn('Unknown role, redirecting to login');
        this.router.navigate(['/login']);
    }
  }

  private checkPendingBooking(): any {
    const pendingBookingData = sessionStorage.getItem('pendingBooking');
    if (pendingBookingData) {
      try {
        const booking = JSON.parse(pendingBookingData);
        // Clear the pending booking data after retrieving it
        sessionStorage.removeItem('pendingBooking');
        return booking;
      } catch (error) {
        console.error('Error parsing pending booking data:', error);
        sessionStorage.removeItem('pendingBooking');
        return null;
      }
    }
    return null;
  }

  private getActiveSessions(): Record<UserRole, { email: string; timestamp: number; sessionId: string } | null> {
    const sessions = localStorage.getItem(this.ACTIVE_SESSIONS_KEY);
    return sessions ? JSON.parse(sessions) : {
      [UserRole.ADMIN]: null,
      [UserRole.DOCTOR]: null,
      [UserRole.PATIENT]: null
    };
  }

  private setActiveSession(role: UserRole, email: string): string {
    const sessions = this.getActiveSessions();
    const sessionId = this.generateSessionId();

    sessions[role] = {
      email,
      timestamp: Date.now(),
      sessionId
    };

    localStorage.setItem(this.ACTIVE_SESSIONS_KEY, JSON.stringify(sessions));
    this.setCurrentSessionId(sessionId);

    return sessionId;
  }

  private forceLogoutPreviousSession(role: UserRole, sessionId: string): void {
    const sessions = this.getActiveSessions();
    const previousSession = sessions[role];

    if (previousSession && previousSession.sessionId !== sessionId) {
      console.log(`🔄 Force logout previous session for role: ${role}`);
      this.clearRoleSession(role);
    }
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private isSessionValid(sessionId: string): boolean {
    return sessionId === this.getCurrentSessionId();
  }

  private getCurrentSessionId(): string | null {
    return localStorage.getItem(this.SESSION_TIMESTAMP_KEY);
  }

  private setCurrentSessionId(sessionId: string): void {
    localStorage.setItem(this.SESSION_TIMESTAMP_KEY, sessionId);
  }

  private checkSessionValidity(): boolean {
    const currentSessionId = this.getCurrentSessionId();
    return currentSessionId ? this.isSessionValid(currentSessionId) : false;
  }

  private clearRoleSession(role: UserRole): void {
    const sessions = this.getActiveSessions();
    delete sessions[role];
    localStorage.setItem(this.ACTIVE_SESSIONS_KEY, JSON.stringify(sessions));
  }

  private mapStringToUserRole(role: string): UserRole {
    switch (role.toUpperCase()) {
      case 'ADMIN':
        return UserRole.ADMIN;
      case 'DOCTOR':
        return UserRole.DOCTOR;
      case 'PATIENT':
        return UserRole.PATIENT;
      default:
        console.warn('Unknown role:', role);
        return UserRole.PATIENT;
    }
  }

  private setAuthData(user: User): void {
    localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
    this.setTabSession(user);
    this.updateLastActivity();
  }

  // Updated logout method to use new organized endpoint
  logout(): void {
    console.log('🚪 Logging out user...');

    // Updated to use new organized endpoint
    this.http.post(`${this.API_URL}/logout`, {}, { headers: this.getAuthHeaders() }).pipe(
      tap(() => console.log('✅ Logout request sent to backend')),
      catchError(error => {
        console.warn('⚠️ Backend logout failed, continuing with local logout:', error);
        return of(null);
      })
    ).subscribe();

    // Clear local session data
    this.clearAuthData();
    this.removeTabSession();

    // Redirect to login page
    this.router.navigate(['/login']);

    console.log('✅ Logout completed');
  }

  clearAuthData(): void {
    console.log('🧹 Clearing authentication data');

    localStorage.removeItem(this.AUTH_TOKEN_KEY);
    localStorage.removeItem(this.CURRENT_USER_KEY);
    localStorage.removeItem(this.TOKEN_EXPIRY_KEY);
    localStorage.removeItem(this.LAST_ACTIVITY_KEY);
    // Data cached by other screens must not outlive the session on a shared computer.
    ['adminUsers', 'doctors', 'doctorSchedules'].forEach((key) => localStorage.removeItem(key));

    this.currentUserSubject.next(null);
    this.cleanupOldTabSessions();
  }

  hasRole(role: UserRole): Observable<boolean> {
    return this.currentUserSubject.asObservable().pipe(
      map(user => user?.role === role)
    );
  }

  getActiveSessionsInfo(): { role: UserRole; email: string; timestamp: number; sessionId: string }[] {
    const sessions = this.getActiveSessions();
    const sessionInfo: { role: UserRole; email: string; timestamp: number; sessionId: string }[] = [];

    Object.entries(sessions).forEach(([role, session]) => {
      if (session) {
        sessionInfo.push({
          role: role as UserRole,
          email: session.email,
          timestamp: session.timestamp,
          sessionId: session.sessionId
        });
      }
    });

    return sessionInfo;
  }

  forceLogoutByRole(role: UserRole): void {
    console.log(`🔄 Force logout for role: ${role}`);
    this.clearRoleSession(role);

    if (this.currentUserValue?.role === role) {
      this.logout();
    }
  }

  ngOnDestroy(): void {
    if (this.tokenCheckInterval) {
      clearInterval(this.tokenCheckInterval);
    }
    if (this.activityTimeout) {
      clearTimeout(this.activityTimeout);
    }
    if (this.storageListener) {
      this.storageListener.unsubscribe();
    }
  }

  private loadUserFromSession(session: { email: string; role: UserRole; timestamp: number }): void {
    // Always fetch user details from backend for session restoration
    this.http.get<User>(`${this.API_URL}/user/by-email/${session.email}`, { headers: this.getAuthHeaders() })
      .pipe(
        tap(user => {
          this.currentUserSubject.next(user);
          this.updateLastActivity();
        }),
        catchError(error => {
          console.error('❌ Error loading user from session:', error);
          this.currentUserSubject.next(null);
          return of(null);
        })
      ).subscribe();
  }

  // Removed unused local user management method. All user data should come from backend APIs.

  updateCurrentUser(updatedUser: any): void {
    const currentUser = this.currentUserValue;
    if (currentUser) {
      const updatedUserData = { ...currentUser, ...updatedUser };
      this.currentUserSubject.next(updatedUserData);
      localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(updatedUserData));
    }
  }

  getDoctorDetails(doctorId: string): Observable<any> {
    console.log('🔍 Fetching doctor details for ID:', doctorId);
    
    // Fetch full doctor profile by doctorId (new endpoint)
    return this.http.get<any>(`${this.API_URL}/doctor/profile/${doctorId}`, { headers: this.getAuthHeaders() }).pipe(
      tap(response => {
        console.log('✅ Doctor details fetched successfully:', response);
        if (response.avatar) {
          if (response.avatar.startsWith('data:image/')) {
            console.log('✅ Found base64 avatar in doctor details (length:', response.avatar.length, ')');
          } else {
            console.log('✅ Found file path avatar in doctor details:', response.avatar);
          }
        } else {
          console.log('❌ No avatar found in doctor details');
        }
      }),
      catchError(error => {
        console.error('❌ Error fetching doctor details:', error);
        return throwError(() => error);
      })
    );
  }

  getDoctorId(userId: string): Observable<string> {
    // This method should return the doctor table ID (DR001) from the user ID (DOC001)
    return this.http.get<any>(`${this.API_URL}/doctor/profile/${userId}`, { headers: this.getAuthHeaders() }).pipe(
      map(response => {
        // The backend now returns the doctor table ID (d.id) as 'id'
        // and the user ID (u.id) as 'userId'
        console.log('🔍 Doctor profile response:', response);
        return response.id || userId;
      }),
      catchError(error => {
        console.error('❌ Error getting doctor ID:', error);
        // Fallback to user ID if there's an error
        return of(userId);
      })
    );
  }
}
