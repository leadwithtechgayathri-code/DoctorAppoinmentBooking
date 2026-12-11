import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../../core/services/auth.service';

interface Session {
  id: number;
  user_id: string;
  jwt_token: string;
  created_at: string;
  expires_at: string;
  name: string;
  email: string;
  role: string;
}

@Component({
  selector: 'app-session-management',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-6">
      <h2 class="text-2xl font-bold mb-6">Session Management</h2>

      <div class="bg-white rounded-lg shadow-md p-6">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-lg font-semibold">Active Sessions</h3>
          <button
            (click)="refreshSessions()"
            class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
            [disabled]="isLoading"
          >
            {{ isLoading ? 'Loading...' : 'Refresh' }}
          </button>
        </div>

        <div *ngIf="error" class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {{ error }}
        </div>

        <div *ngIf="sessions.length === 0 && !isLoading" class="text-gray-500 text-center py-8">
          No active sessions found.
        </div>

        <div *ngIf="sessions.length > 0" class="overflow-x-auto">
          <table class="min-w-full bg-white border border-gray-300">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 border-b border-gray-200 bg-gray-50 text-left text-xs leading-4 font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th class="px-6 py-3 border-b border-gray-200 bg-gray-50 text-left text-xs leading-4 font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th class="px-6 py-3 border-b border-gray-200 bg-gray-50 text-left text-xs leading-4 font-medium text-gray-500 uppercase tracking-wider">
                  Created At
                </th>
                <th class="px-6 py-3 border-b border-gray-200 bg-gray-50 text-left text-xs leading-4 font-medium text-gray-500 uppercase tracking-wider">
                  Expires At
                </th>
                <th class="px-6 py-3 border-b border-gray-200 bg-gray-50 text-left text-xs leading-4 font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody class="bg-white">
              <tr *ngFor="let session of sessions" class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-200">
                  <div>
                    <div class="text-sm leading-5 font-medium text-gray-900">{{ session.name }}</div>
                    <div class="text-sm leading-5 text-gray-500">{{ session.email }}</div>
                  </div>
                </td>
                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-200">
                  <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full"
                        [ngClass]="{
                          'bg-red-100 text-red-800': session.role === 'ADMIN',
                          'bg-blue-100 text-blue-800': session.role === 'DOCTOR',
                          'bg-green-100 text-green-800': session.role === 'PATIENT'
                        }">
                    {{ session.role }}
                  </span>
                </td>
                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-200 text-sm leading-5 text-gray-900">
                  {{ formatDate(session.created_at) }}
                </td>
                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-200 text-sm leading-5 text-gray-900">
                  {{ formatDate(session.expires_at) }}
                </td>
                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-200 text-sm leading-5 font-medium">
                  <button
                    (click)="terminateSession(session.id)"
                    class="text-red-600 hover:text-red-900"
                    [disabled]="terminatingSession === session.id"
                  >
                    {{ terminatingSession === session.id ? 'Terminating...' : 'Terminate' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class SessionManagementComponent implements OnInit {
  sessions: Session[] = [];
  isLoading = false;
  error = '';
  terminatingSession: number | null = null;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.refreshSessions();
  }

  refreshSessions(): void {
    this.isLoading = true;
    this.error = '';

    const token = this.authService.getAuthToken();
    if (!token) {
      this.error = 'No authentication token found';
      this.isLoading = false;
      return;
    }

    this.http.get<Session[]>('http://localhost:3000/api/admin/sessions', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }).subscribe({
      next: (sessions) => {
        this.sessions = sessions;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error fetching sessions:', error);
        this.error = 'Failed to load sessions. Please try again.';
        this.isLoading = false;
      }
    });
  }

  terminateSession(sessionId: number): void {
    this.terminatingSession = sessionId;

    const token = this.authService.getAuthToken();
    if (!token) {
      this.error = 'No authentication token found';
      this.terminatingSession = null;
      return;
    }

    this.http.delete(`http://localhost:3000/api/admin/sessions/${sessionId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }).subscribe({
      next: () => {
        console.log('Session terminated successfully');
        this.refreshSessions();
        this.terminatingSession = null;
      },
      error: (error) => {
        console.error('Error terminating session:', error);
        this.error = 'Failed to terminate session. Please try again.';
        this.terminatingSession = null;
      }
    });
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }
}
