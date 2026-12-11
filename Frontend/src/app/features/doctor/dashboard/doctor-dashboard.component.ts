import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { Appointment, AppointmentStatus } from '../../../core/models/appointment.model';

interface DoctorStats {
  totalAppointments: number;
  todayAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  totalPatients: number;
  availableSlots: number;
}

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="font-body">
      <!-- Top Navigation Bar -->
      <div class="bg-white p-4 flex justify-between items-center shadow-sm">
        <div class="flex items-center space-x-4">
          <div class="flex flex-col space-x-2 text-2xl">
            <h1 class="font-bold font-body">Welcome Back, Dr. {{ currentUser?.name || 'Doctor' }}!</h1>
            <p class="text-[12px] text-gray-500 font-body">Here's what's happening with your patients today.</p>
          </div>
        </div>
        <div class="flex items-center space-x-2">
          <div class="flex">
            <button class="bg-teal-800 text-white px-4 py-1 rounded-l border border-teal-800 font-body" (click)="searchAppointments()">
              Search
            </button>
            <input type="text" [(ngModel)]="searchTerm" placeholder="Search patient name or email"
                   class="border border-gray-300 rounded-r py-1 px-4 w-96 focus:outline-none focus:ring-1 focus:ring-teal-500 placeholder-gray-500 font-body"
                   (keyup.enter)="searchAppointments()">
          </div>
          <span class="text-sm text-gray-600 pl-4 font-body">Today's Date</span>
          <span class="text-sm font-semibold font-body">{{ currentDate | date:'MM/dd/yyyy' }}</span>
          <div class="w-6 h-6 flex items-center justify-center">
            <i class="fas fa-calendar-alt text-gray-600"></i>
          </div>
        </div>
      </div>

      <div class="px-6">
        <!-- Filters -->
        <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div class="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div class="flex items-center space-x-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1 font-body">Date Range</label>
                <div class="flex space-x-2">
                  <input type="date" [(ngModel)]="startDate" class="border border-gray-300 rounded px-3 py-1 text-sm font-body"
                         title="Start Date" (change)="filterData()">
                  <span class="flex items-center font-body">to</span>
                  <input type="date" [(ngModel)]="endDate" class="border border-gray-300 rounded px-3 py-1 text-sm font-body"
                         title="End Date" (change)="filterData()">
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1 font-body">Status</label>
                <select [(ngModel)]="selectedStatus" class="border border-gray-300 rounded px-3 py-1 text-sm font-body"
                        title="Select Status" (change)="filterData()">
                  <option value="" class="font-body">All Status</option>
                  <option value="PENDING" class="font-body">Pending</option>
                  <option value="CONFIRMED" class="font-body">Confirmed</option>
                  <option value="COMPLETED" class="font-body">Completed</option>
                  <option value="CANCELLED" class="font-body">Cancelled</option>
                </select>
              </div>
            </div>
            <div class="flex items-center space-x-2">
              <button (click)="refreshData()" class="bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700 transition-colors text-sm">
                <i class="fas fa-sync-alt mr-2"></i>Refresh
              </button>
            </div>
          </div>
        </div>

        <!-- Stats Cards -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div class="bg-white rounded-lg shadow-sm p-4">
            <div class="flex justify-between items-center">
              <div>
                <p class="text-sm text-gray-500 font-body">Total Appointments</p>
                <h3 class="text-2xl font-bold font-body">{{ doctorStats.totalAppointments }}</h3>
              </div>
              <div class="bg-blue-100 p-3 rounded-full">
                <i class="fas fa-calendar-check text-blue-600"></i>
              </div>
            </div>
            <p class="text-xs text-green-600 mt-2 font-body"><i class="fas fa-arrow-up mr-1"></i> 12% from last week</p>
          </div>

          <div class="bg-white rounded-lg shadow-sm p-4">
            <div class="flex justify-between items-center">
              <div>
                <p class="text-sm text-gray-500 font-body">Pending</p>
                <h3 class="text-2xl font-bold font-body">{{ doctorStats.pendingAppointments }}</h3>
              </div>
              <div class="bg-yellow-100 p-3 rounded-full">
                <i class="fas fa-hourglass-half text-yellow-600"></i>
              </div>
            </div>
            <p class="text-xs text-red-600 mt-2 font-body"><i class="fas fa-arrow-down mr-1"></i> 3% from last week</p>
          </div>

          <div class="bg-white rounded-lg shadow-sm p-4">
            <div class="flex justify-between items-center">
              <div>
                <p class="text-sm text-gray-500 font-body">Confirmed</p>
                <h3 class="text-2xl font-bold font-body">{{ doctorStats.confirmedAppointments }}</h3>
              </div>
              <div class="bg-green-100 p-3 rounded-full">
                <i class="fas fa-check-circle text-green-600"></i>
              </div>
            </div>
            <p class="text-xs text-green-600 mt-2 font-body"><i class="fas fa-arrow-up mr-1"></i> 8% from last week</p>
          </div>

          <div class="bg-white rounded-lg shadow-sm p-4">
            <div class="flex justify-between items-center">
              <div>
                <p class="text-sm text-gray-500 font-body">Cancelled</p>
                <h3 class="text-2xl font-bold font-body">{{ doctorStats.cancelledAppointments }}</h3>
              </div>
              <div class="bg-red-100 p-3 rounded-full">
                <i class="fas fa-times-circle text-red-600"></i>
              </div>
            </div>
            <p class="text-xs text-red-600 mt-2 font-body"><i class="fas fa-arrow-down mr-1"></i> 5% from last week</p>
          </div>
        </div>

        <!-- Upcoming Appointments (Next 7 Days) -->
        <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-lg font-semibold text-gray-900 font-body">Upcoming Appointments (Next 7 Days)</h2>
            <button (click)="navigateToAppointments()" class="text-teal-600 hover:text-teal-800 text-sm font-body">
              View All
            </button>
          </div>
          
          <div *ngIf="upcomingAppointments.length === 0" class="text-center py-8">
            <i class="fas fa-calendar-times text-gray-400 text-4xl mb-4"></i>
            <p class="text-gray-500 font-body">No upcoming appointments</p>
          </div>
          
          <div *ngIf="upcomingAppointments.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div *ngFor="let appointment of upcomingAppointments.slice(0, 6)" 
                 class="bg-gray-50 rounded-lg p-4 border border-gray-200 relative">
              <div class="absolute top-3 right-3">
                <span [class]="getStatusClass(appointment.status)" class="px-2 py-1 text-xs font-semibold rounded-full">
                  {{ getStatusText(appointment.status) }}
                </span>
              </div>
              
              <div class="mb-3">
                <h3 class="font-semibold text-gray-900 font-body">{{ appointment.patientName }}</h3>
                <p class="text-sm text-gray-600 font-body">{{ currentUser?.name }} - {{ appointment.doctorSpecialization }}</p>
              </div>
              
              <div class="mb-3">
                <p class="text-xs text-gray-500 font-body">Appointment ID</p>
                <p class="text-sm font-medium text-gray-900 font-body">{{ appointment.id }}</p>
              </div>
              
              <div class="mb-4">
                <p class="text-xs text-gray-500 font-body">Date & Time</p>
                <p class="text-sm font-medium text-gray-900 font-body">{{ formatDateTime(appointment.appointmentDate, appointment.appointmentTime) }}</p>
              </div>
              
              <div class="flex justify-end">
                <button (click)="viewAppointment(appointment)" 
                        class="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors font-body">
                  View
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Recent Appointments -->
        <div class="bg-white rounded-lg shadow-sm p-6">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-lg font-semibold text-gray-900 font-body">Recent Appointments</h2>
            <button (click)="navigateToAppointments()" class="text-teal-600 hover:text-teal-800 text-sm font-body">
              View All
            </button>
          </div>
          
          <div *ngIf="recentAppointments.length === 0" class="text-center py-8">
            <i class="fas fa-calendar-times text-gray-400 text-4xl mb-4"></i>
            <p class="text-gray-500 font-body">No recent appointments</p>
          </div>
          
                     <div *ngIf="recentAppointments.length > 0" class="overflow-x-auto">
             <table class="min-w-full divide-y divide-gray-200">
               <thead class="bg-gray-50">
                 <tr>
                   <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider font-body">APPOINTMENT ID</th>
                   <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider font-body">PATIENT</th>
                   <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider font-body">DOCTOR</th>
                   <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider font-body">DATE & TIME</th>
                   <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider font-body">DEPARTMENT</th>
                   <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider font-body">STATUS</th>
                   <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider font-body">ACTIONS</th>
                 </tr>
               </thead>
               <tbody class="bg-white divide-y divide-gray-200">
                 <tr *ngFor="let appointment of paginatedAppointments">
                   <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 font-body">
                     {{ appointment.id }}
                   </td>
                   <td class="px-6 py-4 whitespace-nowrap">
                     <div class="text-sm font-medium text-gray-900 font-body">{{ appointment.patientName }}</div>
                     <div class="text-sm text-gray-500 font-body">{{ appointment.patientEmail }}</div>
                   </td>
                   <td class="px-6 py-4 whitespace-nowrap">
                     <div class="text-sm font-medium text-gray-900 font-body">{{ currentUser?.name }}</div>
                     <div class="text-sm text-gray-500 font-body">{{ appointment.doctorSpecialization }}</div>
                   </td>
                   <td class="px-6 py-4 whitespace-nowrap">
                     <div class="text-sm text-gray-900 font-body">{{ formatDateTime(appointment.appointmentDate, appointment.appointmentTime) }}</div>
                   </td>
                   <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-body">
                     {{ appointment.doctorSpecialization }}
                   </td>
                   <td class="px-6 py-4 whitespace-nowrap">
                     <span [class]="getStatusClass(appointment.status)" class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full">
                       {{ getStatusText(appointment.status) }}
                     </span>
                   </td>
                   <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                     <button (click)="viewAppointment(appointment)" 
                             class="text-teal-600 hover:text-teal-900 mr-3 font-body">
                       Details
                     </button>
                     <button *ngIf="appointment.status === AppointmentStatus.PENDING"
                             (click)="approveAppointment(appointment.id)"
                             class="text-green-600 hover:text-green-900 font-body">
                       Approve
                     </button>
                   </td>
                 </tr>
               </tbody>
             </table>
             
             <!-- Pagination Controls -->
             <div *ngIf="totalPages > 1" class="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
               <div class="flex-1 flex justify-between sm:hidden">
                 <button (click)="previousPage()" 
                         [disabled]="currentPage === 1"
                         class="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                   Previous
                 </button>
                 <button (click)="nextPage()" 
                         [disabled]="currentPage === totalPages"
                         class="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                   Next
                 </button>
               </div>
               <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                 <div>
                   <p class="text-sm text-gray-700 font-body">
                     Showing 
                     <span class="font-medium">{{ (currentPage - 1) * itemsPerPage + 1 }}</span>
                     to 
                     <span class="font-medium">{{ Math.min(currentPage * itemsPerPage, recentAppointments.length) }}</span>
                     of 
                     <span class="font-medium">{{ recentAppointments.length }}</span>
                     results
                   </p>
                 </div>
                 <div>
                   <nav class="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                     <button (click)="previousPage()" 
                             [disabled]="currentPage === 1"
                             class="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                       <span class="sr-only">Previous</span>
                       <i class="fas fa-chevron-left"></i>
                     </button>
                     
                     <button *ngFor="let page of getPageNumbers()" 
                             (click)="goToPage(page)"
                             [class]="page === currentPage ? 'bg-teal-50 border-teal-500 text-teal-600' : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'"
                             class="relative inline-flex items-center px-4 py-2 border text-sm font-medium">
                       {{ page }}
                     </button>
                     
                     <button (click)="nextPage()" 
                             [disabled]="currentPage === totalPages"
                             class="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
                       <span class="sr-only">Next</span>
                       <i class="fas fa-chevron-right"></i>
                     </button>
                   </nav>
                 </div>
               </div>
             </div>
           </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class DoctorDashboardComponent implements OnInit, OnDestroy {
  // Make AppointmentStatus available in template
  AppointmentStatus = AppointmentStatus;
  
  // Make Math available in template for pagination calculations
  Math = Math;
  
  currentUser: any = null;
  currentDate = new Date();
  searchTerm = '';
  selectedStatus = '';
  startDate: string;
  endDate: string;
  
  doctorStats: DoctorStats = {
    totalAppointments: 0,
    todayAppointments: 0,
    pendingAppointments: 0,
    confirmedAppointments: 0,
    completedAppointments: 0,
    cancelledAppointments: 0,
    totalPatients: 0,
    availableSlots: 0
  };
  
  recentAppointments: Appointment[] = [];
  upcomingAppointments: Appointment[] = [];
  filteredAppointments: Appointment[] = [];
  
  // Pagination properties
  currentPage = 1;
  itemsPerPage = 5;
  totalPages = 1;
  paginatedAppointments: Appointment[] = [];
  
  private subscription = new Subscription();

  constructor(
    private router: Router,
    private authService: AuthService,
    private appointmentService: AppointmentService
  ) {
    const today = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 7);
    const weekAhead = new Date();
    weekAhead.setDate(today.getDate() + 7);

    this.startDate = this.formatDate(weekAgo);
    this.endDate = this.formatDate(weekAhead);
  }

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadDoctorData();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  loadCurrentUser(): void {
    this.subscription.add(
      this.authService.getCurrentUser().subscribe(user => {
        this.currentUser = user;
        console.log('Current doctor user:', user);
        if (user) {
          this.loadDoctorData();
        }
      })
    );
  }

  loadDoctorData(): void {
    if (!this.currentUser) return;

    console.log('Loading doctor data for:', this.currentUser.id);
    
    // Load doctor appointments
    this.subscription.add(
      this.appointmentService.getDoctorAppointments(this.currentUser.id).subscribe({
        next: (appointments) => {
          console.log('Doctor appointments loaded:', appointments);
          this.processAppointments(appointments);
        },
        error: (error) => {
          console.error('Error loading doctor appointments:', error);
        }
      })
    );
  }

  private processAppointments(appointments: Appointment[]): void {
    this.filteredAppointments = appointments;
    
    // Sort by creation date for recent appointments
    this.recentAppointments = appointments
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Get upcoming appointments (next 7 days)
    const today = new Date();
    const weekAhead = new Date();
    weekAhead.setDate(today.getDate() + 7);
    
    this.upcomingAppointments = appointments
      .filter(a => {
        const appointmentDate = new Date(a.appointmentDate);
        return appointmentDate >= today && appointmentDate <= weekAhead && 
               (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED);
      })
      .sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime());

    // Calculate statistics
    const todayStr = today.toISOString().split('T')[0];
    
    this.doctorStats = {
      totalAppointments: appointments.length,
      todayAppointments: appointments.filter(a => a.appointmentDate === todayStr).length,
      pendingAppointments: appointments.filter(a => a.status === AppointmentStatus.PENDING).length,
      confirmedAppointments: appointments.filter(a => a.status === AppointmentStatus.CONFIRMED).length,
      completedAppointments: appointments.filter(a => a.status === AppointmentStatus.COMPLETED).length,
      cancelledAppointments: appointments.filter(a => a.status === AppointmentStatus.CANCELLED).length,
      totalPatients: new Set(appointments.map(a => a.patientId)).size,
      availableSlots: 0
    };

    console.log('Doctor stats calculated:', this.doctorStats);
    
    // Update pagination
    this.updatePagination();
  }

  filterData(): void {
    if (!this.filteredAppointments.length) return;

    let filtered = this.filteredAppointments;

    // Filter by date range
    if (this.startDate && this.endDate) {
      filtered = filtered.filter(a => {
        const appointmentDate = a.appointmentDate;
        return appointmentDate >= this.startDate && appointmentDate <= this.endDate;
      });
    }

    // Filter by status
    if (this.selectedStatus) {
      filtered = filtered.filter(a => a.status === this.selectedStatus as AppointmentStatus);
    }

    // Filter by search term
    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(a => 
        a.patientName.toLowerCase().includes(searchLower) ||
        a.patientEmail.toLowerCase().includes(searchLower) ||
        a.id.toLowerCase().includes(searchLower)
      );
    }

    this.recentAppointments = filtered
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
    // Reset to first page and update pagination
    this.currentPage = 1;
    this.updatePagination();
  }

  searchAppointments(): void {
    this.filterData();
  }

  refreshData(): void {
    console.log('Refreshing doctor data...');
    this.loadDoctorData();
  }

  // Pagination methods
  updatePagination(): void {
    this.totalPages = Math.ceil(this.recentAppointments.length / this.itemsPerPage);
    this.currentPage = Math.min(this.currentPage, this.totalPages || 1);
    
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.paginatedAppointments = this.recentAppointments.slice(startIndex, endIndex);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.updatePagination();
    }
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.updatePagination();
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;
    
    if (this.totalPages <= maxVisiblePages) {
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      const startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
      const endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
    }
    
    return pages;
  }

  navigateToAppointments(): void {
    this.router.navigate(['/doctor/appointments']);
  }

  viewAppointment(appointment: Appointment): void {
    console.log('Viewing appointment:', appointment);
    this.router.navigate(['/doctor/appointments']);
  }

  approveAppointment(appointmentId: string): void {
    console.log('Approving appointment:', appointmentId);
    this.appointmentService.updateAppointmentStatus(appointmentId, AppointmentStatus.CONFIRMED).subscribe({
      next: () => {
        console.log('Appointment approved successfully');
        this.refreshData();
      },
      error: (error) => {
        console.error('Error approving appointment:', error);
      }
    });
  }

  formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  formatDateTime(date: string, time: string): string {
    const dateObj = new Date(date);
    const formattedDate = dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    // "14:00:00" -> "02:00 PM"
    const m = String(time || '').match(/^(\d{1,2}):(\d{2})/);
    let formattedTime = time;
    if (m) {
      const h = parseInt(m[1], 10);
      formattedTime = `${String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0')}:${m[2]} ${h >= 12 ? 'PM' : 'AM'}`;
    }
    return `${formattedDate} at ${formattedTime}`;
  }

  getStatusClass(status: AppointmentStatus): string {
    switch (status) {
      case AppointmentStatus.PENDING:
        return 'bg-yellow-100 text-yellow-800';
      case AppointmentStatus.CONFIRMED:
        return 'bg-green-100 text-green-800';
      case AppointmentStatus.COMPLETED:
        return 'bg-blue-100 text-blue-800';
      case AppointmentStatus.CANCELLED:
        return 'bg-red-100 text-red-800';
      case AppointmentStatus.NO_SHOW:
        return 'bg-gray-100 text-gray-800';
      case AppointmentStatus.RESCHEDULE_REQUESTED:
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusText(status: AppointmentStatus): string {
    switch (status) {
      case AppointmentStatus.PENDING:
        return 'PENDING';
      case AppointmentStatus.CONFIRMED:
        return 'CONFIRMED';
      case AppointmentStatus.COMPLETED:
        return 'COMPLETED';
      case AppointmentStatus.CANCELLED:
        return 'CANCELLED';
      case AppointmentStatus.NO_SHOW:
        return 'NO SHOW';
      case AppointmentStatus.RESCHEDULE_REQUESTED:
        return 'RESCHEDULE REQUESTED';
      default:
        return status;
    }
  }
}
