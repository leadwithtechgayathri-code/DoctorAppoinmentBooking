import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppointmentService } from '../../../core/services/appointment.service';
import { DoctorSlot, WeeklySchedule } from '../../../core/models/appointment.model';
import { AuthService } from '../../../core/services/auth.service';
import { CustomModalComponent } from '../../../shared/custom-modal/custom-modal.component';
import { ToastComponent } from '../../../shared/toast/toast.component';

@Component({
  selector: 'app-doctor-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomModalComponent, ToastComponent],
  templateUrl: './doctor-schedule.component.html',
  styleUrls: ['./doctor-schedule.component.css']
})
export class DoctorScheduleComponent implements OnInit {
  currentDoctorId: string = '';
  actualDoctorId: string = ''; // This will store the correct doctor ID (DR001)
  weeklySchedule: WeeklySchedule | null = null;
  selectedDate: string = '';
  showAddSlotModal: boolean = false;
  showEditSlotModal: boolean = false;
  editingSlot: DoctorSlot | null = null;
  editSlot = {
    id: '',
    date: '',
    startTime: '',
    endTime: '',
    maxPatients: 5,
    isAvailable: true
  };

  // Form data for new slot
  newSlot = {
    date: '',
    startTime: '',
    endTime: '',
    maxPatients: 5,
    isAvailable: true
  };

  // Week navigation
  currentWeekStart: Date = new Date();
  weekDays: { date: string; dayName: string; dayNumber: number }[] = [];
  showDeleteModal = false;
  slotToDelete: DoctorSlot | null = null;
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' | 'info' = 'info';

  constructor(
    private appointmentService: AppointmentService,
    private authService: AuthService
  ) {}

  private getMostRecentSunday(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    if (d.getDay() === 0) return d;
    d.setDate(d.getDate() - d.getDay());
    return d;
  }

  ngOnInit(): void {
    this.currentWeekStart = this.getMostRecentSunday(new Date());
    this.generateWeekDays();
    this.loadCurrentDoctor();
    this.testDateRange();
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  initializeWeek(): void {
    this.currentWeekStart = this.getMostRecentSunday(new Date());
    console.log('📅 Week initialized:', {
      startDate: this.currentWeekStart.toISOString().split('T')[0],
      dayOfWeek: this.currentWeekStart.getDay(),
      fullDate: this.currentWeekStart.toISOString()
    });
    this.generateWeekDays();
  }

  generateWeekDays(): void {
    this.weekDays = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(this.currentWeekStart);
      date.setDate(this.currentWeekStart.getDate() + i);
      // Use local date string for comparison and display
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;
      this.weekDays.push({
        date: formattedDate,
        dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNumber: date.getDate()
      });
    }
    console.log('📅 Week days generated:', this.weekDays.map(d => `${d.dayName} ${d.date}`));
  }

  getWeekEndDate(): string {
    const weekEnd = new Date(this.currentWeekStart);
    weekEnd.setDate(this.currentWeekStart.getDate() + 6); // Add 6 days to get to Saturday
    return weekEnd.toISOString().split('T')[0];
  }

  loadCurrentDoctor(): void {
    const user = this.authService.currentUserValue;
    console.log('🔍 Current user:', user);

    if (user && user.role === 'DOCTOR') {
      this.currentDoctorId = user.id; // This is the user ID (DOC001)
      console.log('✅ User is logged in as doctor:', user.name);

      // Get the actual doctor ID (DR001) from the database
      this.authService.getDoctorId(user.id).subscribe({
        next: (doctorId) => {
          this.actualDoctorId = doctorId;
          console.log('✅ Loaded doctor ID:', doctorId, 'for user:', user.id);
          this.loadWeeklySchedule();
        },
        error: (error) => {
          console.error('❌ Error getting doctor ID:', error);
          // Fallback to user ID if doctor details not found
          this.actualDoctorId = user.id;
          this.loadWeeklySchedule();
        }
      });
    } else {
      console.log('❌ User is not logged in as doctor or not authenticated');
      console.log('User role:', user?.role);
    }
  }

  loadWeeklySchedule(): void {
    if (!this.actualDoctorId) {
      console.log('❌ No actual doctor ID available for loading weekly schedule');
      return;
    }

    // Get the week start (Sunday) and end (Saturday) dates
    const weekStartDate = this.weekDays[0].date; // Get Sunday from weekDays array
    const weekEndDate = this.weekDays[6].date;   // Get Saturday from weekDays array

    console.log(`🔄 Loading weekly schedule for doctor: ${this.actualDoctorId}`);
    console.log(`📅 Week days:`, this.weekDays.map(d => `${d.dayName} ${d.date}`));
    console.log(`📅 Using date range: ${weekStartDate} (Sun) to ${weekEndDate} (Sat)`);

    // Load from backend API using the actual doctor ID and correct date range
    this.appointmentService.getWeeklySchedule(this.actualDoctorId, weekStartDate, weekEndDate)
      .subscribe({
        next: (schedule) => {
          console.log('✅ Weekly schedule loaded from API:', schedule);
          console.log('📊 Schedule details:', {
            doctorId: schedule.doctorId,
            weekStartDate: weekStartDate,
            weekEndDate: weekEndDate,
            totalDates: Object.keys(schedule.dailySlots).length,
            totalSlots: Object.values(schedule.dailySlots).reduce((total, slots) => total + slots.length, 0)
          });

          // Update the schedule with correct date range
          this.weeklySchedule = {
            ...schedule,
            weekStartDate: weekStartDate,
            weekEndDate: weekEndDate
          };
        },
        error: (error) => {
          console.error('❌ Error loading weekly schedule:', error);
          console.log('🔄 Creating empty schedule as fallback');
          // Create empty schedule if API fails
          this.weeklySchedule = {
            doctorId: this.actualDoctorId,
            weekStartDate,
            weekEndDate,
            dailySlots: {}
          };
        }
      });
  }

  previousWeek(): void {
    this.currentWeekStart.setDate(this.currentWeekStart.getDate() - 7);
    this.currentWeekStart = this.getMostRecentSunday(this.currentWeekStart);
    this.generateWeekDays();
    this.loadWeeklySchedule();
  }

  nextWeek(): void {
    this.currentWeekStart.setDate(this.currentWeekStart.getDate() + 7);
    this.currentWeekStart = this.getMostRecentSunday(this.currentWeekStart);
    this.generateWeekDays();
    this.loadWeeklySchedule();
  }

  getSlotsForDate(date: string): DoctorSlot[] {
    if (!this.weeklySchedule) return [];
    return this.weeklySchedule.dailySlots[date] || [];
  }

  openAddSlotModal(date: string): void {
    this.selectedDate = date;
    this.newSlot.date = date;
    this.showAddSlotModal = true;
  }

  closeAddSlotModal(): void {
    this.showAddSlotModal = false;
    this.resetNewSlotForm();
  }

  resetNewSlotForm(): void {
    this.newSlot = {
      date: '',
      startTime: '',
      endTime: '',
      maxPatients: 5,
      isAvailable: true
    };
  }

  showToastMessage(message: string, type: 'success' | 'error' | 'info' = 'info') {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
  }

  onToastClosed() {
    this.showToast = false;
  }

  addSlot(): void {
    if (!this.validateSlotForm()) return;

    // Create slot data for API
    const slotData = {
      doctorId: this.actualDoctorId, // Use actualDoctorId for slot creation
      date: this.newSlot.date,
      startTime: this.newSlot.startTime,
      endTime: this.newSlot.endTime,
      maxPatients: this.newSlot.maxPatients,
      bookedCount: 0,
      isAvailable: this.newSlot.isAvailable
    };

    console.log('➕ Creating slot with doctor ID:', this.actualDoctorId);
    console.log('📋 Slot data:', slotData);

    // Create slot via API
    this.appointmentService.createDoctorSlot(this.actualDoctorId, slotData).subscribe({
      next: (createdSlot) => {
        console.log('✅ Slot created successfully via API:', createdSlot);
        console.log('📋 Created slot details:', {
          id: createdSlot.id,
          date: createdSlot.date,
          startTime: createdSlot.startTime,
          endTime: createdSlot.endTime,
          maxPatients: createdSlot.maxPatients
        });

        // Update local weekly schedule
        if (!this.weeklySchedule) {
          console.log('🔄 No weekly schedule found, reloading...');
          this.loadWeeklySchedule();
          return;
        }

        if (!this.weeklySchedule.dailySlots[createdSlot.date]) {
          console.log(`🔄 Creating new date entry for: ${createdSlot.date}`);
          this.weeklySchedule.dailySlots[createdSlot.date] = [];
        }

        console.log(`➕ Adding slot to date: ${createdSlot.date}`);
        this.weeklySchedule.dailySlots[createdSlot.date].push(createdSlot);
        console.log(`✅ Updated weekly schedule. Total slots for ${createdSlot.date}:`, this.weeklySchedule.dailySlots[createdSlot.date].length);

        this.closeAddSlotModal();
        this.showToastMessage('Time slot added successfully!', 'success');

        // Force refresh the weekly schedule to ensure UI is updated
        setTimeout(() => {
          console.log('🔄 Refreshing weekly schedule to update UI...');
          this.loadWeeklySchedule();
        }, 500);
      },
      error: (error) => {
        console.error('❌ Error creating slot via API:', error);
        console.error('📊 Error details:', error);
        this.showToastMessage('Error creating time slot. Please try again.', 'error');
      }
    });
  }

  validateSlotForm(): boolean {
    if (!this.newSlot.date || !this.newSlot.startTime || !this.newSlot.endTime) {
      this.showToastMessage('Please fill in all required fields', 'error');
      return false;
    }

    if (this.newSlot.startTime >= this.newSlot.endTime) {
      this.showToastMessage('Start time must be before end time', 'error');
      return false;
    }

    if (this.newSlot.maxPatients < 1) {
      this.showToastMessage('Maximum patients must be at least 1', 'error');
      return false;
    }

    // Check for duplicate slots
    if (this.checkForDuplicateSlot()) {
      this.showToastMessage('A slot with the same date and time already exists', 'error');
      return false;
    }

    return true;
  }

  checkForDuplicateSlot(): boolean {
    if (!this.weeklySchedule || !this.weeklySchedule.dailySlots[this.newSlot.date]) {
      return false;
    }

    const existingSlots = this.weeklySchedule.dailySlots[this.newSlot.date];
    return existingSlots.some((slot: any) =>
      slot.startTime === this.newSlot.startTime &&
      slot.endTime === this.newSlot.endTime
    );
  }

  deleteSlot(slotId: string): void {
    const slot = this.findSlotById(slotId);
    if (slot) {
      this.slotToDelete = slot;
      this.showDeleteModal = true;
    }
  }

  confirmDeleteSlot(): void {
    if (!this.slotToDelete) return;
    const slotId = this.slotToDelete.id;
    const slotDate = this.slotToDelete.date;
    this.appointmentService.deleteDoctorSlot(slotId).subscribe({
      next: (success) => {
        if (this.weeklySchedule && this.weeklySchedule.dailySlots[slotDate]) {
          this.weeklySchedule.dailySlots[slotDate] =
            this.weeklySchedule.dailySlots[slotDate].filter(s => s.id !== slotId);
        }
        this.showDeleteModal = false;
        this.slotToDelete = null;
        this.showToastMessage('Time slot deleted successfully!', 'success');
      },
      error: (error) => {
        this.showDeleteModal = false;
        this.slotToDelete = null;
        this.showToastMessage('Error deleting time slot. Please try again.', 'error');
      }
    });
  }

  cancelDeleteSlot(): void {
    this.showDeleteModal = false;
    this.slotToDelete = null;
  }

  findSlotById(slotId: string): DoctorSlot | null {
    if (!this.weeklySchedule) return null;
    for (const date in this.weeklySchedule.dailySlots) {
      const slot = this.weeklySchedule.dailySlots[date].find(s => s.id === slotId);
      if (slot) return slot;
    }
    return null;
  }

  toggleSlotAvailability(slot: DoctorSlot): void {
    const newAvailability = !slot.isAvailable;
    this.appointmentService.updateDoctorSlot(slot.id, { isAvailable: newAvailability })
      .subscribe({
        next: () => {
          slot.isAvailable = newAvailability;
        },
        error: (error) => {
          alert('Error updating slot availability. Please try again.');
        }
      });
  }

  openEditSlotModal(slot: DoctorSlot): void {
    this.editingSlot = slot;
    this.editSlot = {
      id: slot.id,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      maxPatients: slot.maxPatients,
      isAvailable: slot.isAvailable
    };
    this.showEditSlotModal = true;
  }

  closeEditSlotModal(): void {
    this.showEditSlotModal = false;
    this.editingSlot = null;
    this.editSlot = {
      id: '',
      date: '',
      startTime: '',
      endTime: '',
      maxPatients: 5,
      isAvailable: true
    };
  }

  updateSlot(): void {
    if (!this.editingSlot) return;
    if (!this.editSlot.date || !this.editSlot.startTime || !this.editSlot.endTime) {
      this.showToastMessage('Please fill in all required fields', 'error');
      return;
    }
    if (this.editSlot.startTime >= this.editSlot.endTime) {
      this.showToastMessage('Start time must be before end time', 'error');
      return;
    }
    if (this.editSlot.maxPatients < 1) {
      this.showToastMessage('Maximum patients must be at least 1', 'error');
      return;
    }
    // Call API to update slot
    const updates = {
      startTime: this.editSlot.startTime,
      endTime: this.editSlot.endTime,
      maxPatients: this.editSlot.maxPatients,
      isAvailable: this.editSlot.isAvailable
    };
    this.appointmentService.updateDoctorSlot(this.editSlot.id, updates)
      .subscribe({
        next: (updatedSlot) => {
          // Update local slot
          if (this.weeklySchedule) {
            const slots = this.weeklySchedule.dailySlots[this.editSlot.date];
            if (slots) {
              const idx = slots.findIndex(s => s.id === this.editSlot.id);
              if (idx !== -1) {
                slots[idx] = { ...slots[idx], ...updates, ...updatedSlot };
              }
            }
          }
          this.closeEditSlotModal();
          this.showToastMessage('Slot updated successfully!', 'success');
          setTimeout(() => {
            this.loadWeeklySchedule();
          }, 300);
        },
        error: (error) => {
          this.showToastMessage('Error updating slot. Please try again.', 'error');
        }
      });
  }

  formatTime(time: string): string {
    return new Date(`2000-01-01T${time}:00`).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getSlotStatusClass(slot: DoctorSlot): string {
    if (!slot.isAvailable) return 'bg-gray-300';
    if (slot.bookedCount >= slot.maxPatients) return 'bg-red-100 border-red-300';
    if (slot.bookedCount > 0) return 'bg-yellow-100 border-yellow-300';
    return 'bg-green-100 border-green-300';
  }

  getSlotStatusText(slot: DoctorSlot): string {
    if (!slot.isAvailable) return 'Unavailable';
    if (slot.bookedCount >= slot.maxPatients) return 'Fully Booked';
    if (slot.bookedCount > 0) return `${slot.bookedCount}/${slot.maxPatients} Booked`;
    return 'Available';
  }

  // Utility method to check if a date is today (for UI highlight)
  isToday(date: string): boolean {
    const today = new Date();
    const [year, month, day] = date.split('-').map(Number);
    return (
      today.getFullYear() === year &&
      today.getMonth() + 1 === month &&
      today.getDate() === day
    );
  }

  // Utility methods for development and testing
  clearAllSchedulesFromLocalStorage(): void {
    if (confirm('Are you sure you want to clear all saved schedules? This action cannot be undone.')) {
      // This method is deprecated - schedules are now stored in the database
      alert('Schedules are now stored in the database. Please use the admin panel to manage schedules.');
    }
  }

  exportSchedulesToJSON(): void {
    // This method is deprecated - schedules are now stored in the database
    alert('Schedules are now stored in the database. Please use the admin panel to export data.');
  }

  getTotalSlotsForWeek(): number {
    if (!this.weeklySchedule) return 0;
    return Object.values(this.weeklySchedule.dailySlots)
      .reduce((total, slots) => total + slots.length, 0);
  }

  getAvailableSlotsForWeek(): number {
    if (!this.weeklySchedule) return 0;
    return Object.values(this.weeklySchedule.dailySlots)
      .flat()
      .filter(slot => slot.isAvailable && slot.bookedCount < slot.maxPatients)
      .length;
  }

  // Test method to verify date range functionality
  testDateRange(): void {
    console.log('🧪 Starting date range test...');

    // Test 1: Initialize week
    this.initializeWeek();
    console.log('Test 1: Week Initialization');
    console.log('Current week start:', this.currentWeekStart.toISOString());
    console.log('Day of week:', this.currentWeekStart.getDay(), '(should be 0 for Sunday)');

    // Test 2: Check week days generation
    console.log('\nTest 2: Week Days Generation');
    this.weekDays.forEach((day, index) => {
      const date = new Date(day.date);
      console.log(`Day ${index}:`, {
        date: day.date,
        dayName: day.dayName,
        dayNumber: day.dayNumber,
        dayOfWeek: date.getDay()
      });
    });

    // Test 3: Verify start and end dates
    const startDate = this.weekDays[0].date;
    const endDate = this.weekDays[6].date;
    console.log('\nTest 3: Date Range Verification');
    console.log('Start date:', startDate, '(should be 2025-07-20)');
    console.log('End date:', endDate, '(should be 2025-07-26)');

    // Test 4: Test week navigation
    console.log('\nTest 4: Week Navigation');
    console.log('Initial week:', this.weekDays.map(d => d.date));

    this.nextWeek();
    console.log('After next week:', this.weekDays.map(d => d.date));

    this.previousWeek();
    console.log('After previous week (should match initial):', this.weekDays.map(d => d.date));

    // Test 5: Verify all dates are in correct format
    console.log('\nTest 5: Date Format Verification');
    const dateFormatValid = this.weekDays.every(day => {
      const isValidFormat = /^\d{4}-\d{2}-\d{2}$/.test(day.date);
      const date = new Date(day.date);
      const isValidDate = !isNaN(date.getTime());
      return isValidFormat && isValidDate;
    });
    console.log('All dates in valid format:', dateFormatValid);

    // Run the actual schedule load
    console.log('\n🧪 Testing actual schedule load...');
    this.loadWeeklySchedule();
  }

  // Note: localStorage methods have been removed as schedules are now stored in the database

  // Make slot unavailable
  makeSlotUnavailable(slot: DoctorSlot): void {
    if (slot.bookedCount > 0) {
      this.showToastMessage('Cannot make slot unavailable when it has booked appointments', 'error');
      return;
    }

    const reason = prompt('Reason for making slot unavailable (optional):') || 'Doctor unavailability';

    this.appointmentService.makeSlotUnavailable(slot.id, reason).subscribe({
      next: (response) => {
        slot.isAvailable = false;
        this.showToastMessage('Slot made unavailable successfully', 'success');
        // Reload schedule to reflect changes
        setTimeout(() => {
          this.loadWeeklySchedule();
        }, 500);
      },
      error: (error) => {
        console.error('Error making slot unavailable:', error);
        const errorMessage = error.error?.message || 'Failed to make slot unavailable';
        this.showToastMessage(errorMessage, 'error');
      }
    });
  }
}
