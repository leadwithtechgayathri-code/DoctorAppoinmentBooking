import { Injectable } from '@angular/core';
import { Observable, of, BehaviorSubject, throwError } from 'rxjs';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { tap, catchError, map, switchMap } from 'rxjs/operators';
import {
  Doctor,
  DoctorSlot,
  Appointment,
  AppointmentStatus,
  MedicalCategory,
  BookingRequest,
  SlotAvailability,
  WeeklySchedule
} from '../models/appointment.model';
import { AuthService } from './auth.service';
import { DEPARTMENTS } from '../constants/departments';

@Injectable({
  providedIn: 'root'
})
export class AppointmentService {
  private apiUrl = 'http://localhost:3000/api';
  private appointmentsSubject = new BehaviorSubject<Appointment[]>([]);
  private doctorSlotsSubject = new BehaviorSubject<DoctorSlot[]>([]);
  private doctorsSubject = new BehaviorSubject<Doctor[]>([]);

  appointments$ = this.appointmentsSubject.asObservable();
  doctorSlots$ = this.doctorSlotsSubject.asObservable();
  doctors$ = this.doctorsSubject.asObservable();

  // Subject to notify components about slot updates
  private slotUpdateSubject = new BehaviorSubject<boolean>(false);
  slotUpdated$ = this.slotUpdateSubject.asObservable();

  // Cache to prevent repeated loading
  private loadingCache = new Map<string, any>();
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {
    console.log('🚀 AppointmentService initializing...');

    // Do only essential initialization synchronously
    this.loadInitialDataAsync();
  }

  // Helper method to get authentication headers
  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getAuthToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  // Method to ensure service is initialized before use
  public async ensureInitialized(): Promise<void> {
    if (this.isInitialized) {
      return Promise.resolve();
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.loadInitialDataAsync().then(() => {
      this.isInitialized = true;
    });

    return this.initializationPromise;
  }

  private async loadInitialDataAsync(): Promise<void> {
    try {
      console.log('📊 Loading appointment service data asynchronously...');

      // Load data in chunks to prevent blocking
      await this.loadDataInChunks();

      console.log('✅ AppointmentService initialization completed');
    } catch (error) {
      console.error('❌ Error in AppointmentService initialization:', error);
    }
  }

  private async loadDataInChunks(): Promise<void> {
    // Chunk 1: Essential data
    await new Promise(resolve => {
      setTimeout(() => {
        this.createInitialDataIfNeeded();
        this.loadDoctorsFromLocalStorage();
        resolve(void 0);
      }, 10);
    });

    // Chunk 2: Appointments
    await new Promise(resolve => {
      setTimeout(() => {
        this.loadAppointmentsFromLocalStorage();
        resolve(void 0);
      }, 20);
    });

    // Chunk 3: Sample slots
    await new Promise(resolve => {
      setTimeout(() => {
        this.loadSampleSlots();
        resolve(void 0);
      }, 30);
    });

    // Chunk 4: Data consolidation
    await new Promise(resolve => {
      setTimeout(() => {
        this.consolidateAppointmentStorage();
        resolve(void 0);
      }, 40);
    });

    // Chunk 5: Slot count reset (non-critical)
    setTimeout(() => {
      this.resetSlotBookedCounts();
    }, 1000);
  }

  private loadInitialData(): void {
    // Load data from localStorage
    this.loadDoctorsFromLocalStorage();
    this.loadSampleSlots();
    this.loadSampleAppointments();
  }

  private extractSpecialization(qualification: string): string {
    if (!qualification) return 'General Medicine';

    console.log('Extracting specialization from:', qualification);

    // Common specializations to look for in the qualification string
    const specializationMap = {
      'cardiology': 'Cardiology',
      'cardiac': 'Cardiology',
      'heart': 'Cardiology',
      'dermatology': 'Dermatology',
      'dermatologist': 'Dermatology',
      'skin': 'Dermatology',
      'pediatrics': 'Pediatrics',
      'pediatrician': 'Pediatrics',
      'child': 'Pediatrics',
      'children': 'Pediatrics',
      'neurology': 'Neurology',
      'neurologist': 'Neurology',
      'brain': 'Neurology',
      'neuro': 'Neurology',
      'orthopedics': 'Orthopedics',
      'orthopedic': 'Orthopedics',
      'bone': 'Orthopedics',
      'joint': 'Orthopedics',
      'surgery': 'Surgery',
      'surgeon': 'Surgery',
      'gynecology': 'Gynecology',
      'gynecologist': 'Gynecology',
      'obstetrics': 'Obstetrics',
      'obstetrician': 'Obstetrics',
      'psychiatry': 'Psychiatry',
      'psychiatrist': 'Psychiatry',
      'mental': 'Psychiatry',
      'radiology': 'Radiology',
      'radiologist': 'Radiology',
      'pathology': 'Pathology',
      'pathologist': 'Pathology',
      'oncology': 'Oncology',
      'oncologist': 'Oncology',
      'cancer': 'Oncology',
      'ophthalmology': 'Ophthalmology',
      'ophthalmologist': 'Ophthalmology',
      'eye': 'Ophthalmology',
      'ent': 'ENT',
      'ear': 'ENT',
      'nose': 'ENT',
      'throat': 'ENT',
      'anesthesiology': 'Anesthesiology',
      'anesthesiologist': 'Anesthesiology',
      'emergency': 'Emergency Medicine',
      'general': 'General Medicine',
      'family': 'Family Medicine',
      'internal': 'Internal Medicine'
    };

    const qualLower = qualification.toLowerCase();

    // Check for exact matches first
    for (const [key, value] of Object.entries(specializationMap)) {
      if (qualLower.includes(key)) {
        console.log('Found specialization:', value, 'from:', qualification);
        return value;
      }
    }

    // If no specific specialization found, return General Medicine
    console.log('No specific specialization found, defaulting to General Medicine');
    return 'General Medicine';
  }

  private loadDoctorsFromLocalStorage(): void {
    try {
      const doctorsJson = localStorage.getItem('doctors');
      if (doctorsJson) {
        const doctors = JSON.parse(doctorsJson) as Doctor[];
        this.doctorsSubject.next(doctors);
        console.log('✅ Loaded doctors from localStorage:', doctors.length);
      } else {
        console.log('No doctors found in localStorage, creating sample data');
        this.createSampleDoctors();
      }
    } catch (error) {
      console.error('Error loading doctors from localStorage:', error);
      this.createSampleDoctors();
    }
  }

  private loadSampleDoctors(): void {
    const sampleDoctors: Doctor[] = [
      {
        id: 'DOC001',
        name: 'Dr. Sarah Johnson',
        specialization: 'Cardiology',
        email: 'sarah.johnson@hospital.com',
        phone: '+1-555-0101',
        experience: 15,
        department: 'Cardiology',
        licenseNumber: 'MD123456',
        consultationFee: 200,
        profileImage: undefined,
        isActive: true,
        gender: 'Female',
        languages: ['English', 'Spanish'],
        qualification: 'MBBS, MD - Cardiology',
        location: 'New York',
        rating: 4.8,
        totalReviews: 156,
        slots: []
      },
      {
        id: 'DOC002',
        name: 'Dr. Michael Chen',
        specialization: 'Dermatology',
        email: 'michael.chen@hospital.com',
        phone: '+1-555-0102',
        experience: 12,
        department: 'Dermatology',
        licenseNumber: 'MD789012',
        consultationFee: 180,
        profileImage: undefined,
        isActive: true,
        gender: 'Male',
        languages: ['English', 'Mandarin'],
        qualification: 'MBBS, MD - Dermatology',
        location: 'Los Angeles',
        rating: 4.6,
        totalReviews: 89,
        slots: []
      },
      {
        id: 'DOC003',
        name: 'Dr. Emily Rodriguez',
        specialization: 'Pediatrics',
        email: 'emily.rodriguez@hospital.com',
        phone: '+1-555-0103',
        experience: 10,
        department: 'Pediatrics',
        licenseNumber: 'MD345678',
        consultationFee: 150,
        profileImage: undefined,
        isActive: true,
        gender: 'Female',
        languages: ['English', 'Spanish'],
        qualification: 'MBBS, MD - Pediatrics',
        location: 'Chicago',
        rating: 4.7,
        totalReviews: 203,
        slots: []
      },
      {
        id: 'DOC004',
        name: 'Dr. David Kim',
        specialization: 'Neurology',
        email: 'david.kim@hospital.com',
        phone: '+1-555-0104',
        experience: 18,
        department: 'Neurology',
        licenseNumber: 'MD901234',
        consultationFee: 220,
        profileImage: undefined,
        isActive: true,
        gender: 'Male',
        languages: ['English', 'Korean'],
        qualification: 'MBBS, MD - Neurology',
        location: 'Houston',
        rating: 4.9,
        totalReviews: 178,
        slots: []
      },
      {
        id: 'DOC005',
        name: 'Dr. Lisa Thompson',
        specialization: 'Orthopedics',
        email: 'lisa.thompson@hospital.com',
        phone: '+1-555-0105',
        experience: 14,
        department: 'Orthopedics',
        licenseNumber: 'MD567890',
        consultationFee: 250,
        profileImage: undefined,
        isActive: true,
        gender: 'Female',
        languages: ['English'],
        qualification: 'MBBS, MD - Orthopedics',
        location: 'Phoenix',
        rating: 4.5,
        totalReviews: 134,
        slots: []
      }
    ];

    this.doctorsSubject.next(sampleDoctors);
    localStorage.setItem('doctors', JSON.stringify(sampleDoctors));
    console.log('✅ Created sample doctors:', sampleDoctors.length);
  }

  private loadSampleSlots(): void {
    try {
      const slotsJson = localStorage.getItem('doctorSchedules');
      if (slotsJson) {
        const slots = JSON.parse(slotsJson) as DoctorSlot[];
        this.doctorSlotsSubject.next(slots);
        console.log('✅ Loaded slots from localStorage:', slots.length);
      } else {
        console.log('No slots found in localStorage, creating sample data');
        this.createSampleSlots();
      }
    } catch (error) {
      console.error('Error loading slots from localStorage:', error);
      this.createSampleSlots();
    }
  }

  private createSampleSlots(): void {
    const sampleSlots: DoctorSlot[] = [];
    const doctors = this.doctorsSubject.value;
    const today = new Date();

    doctors.forEach(doctor => {
      // Create slots for the next 7 days
      for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        const dateString = date.toISOString().split('T')[0];

        // Morning slots (9 AM - 12 PM)
        for (let hour = 9; hour < 12; hour++) {
          sampleSlots.push({
            id: `slot_${doctor.id}_${dateString}_${hour}`,
            doctorId: doctor.id,
            date: dateString,
            startTime: `${hour.toString().padStart(2, '0')}:00`,
            endTime: `${(hour + 1).toString().padStart(2, '0')}:00`,
            maxPatients: 3,
            maxCapacity: 3,
            bookedCount: Math.floor(Math.random() * 2), // Random booked count
            isAvailable: true,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }

        // Afternoon slots (2 PM - 5 PM)
        for (let hour = 14; hour < 17; hour++) {
          sampleSlots.push({
            id: `slot_${doctor.id}_${dateString}_${hour}`,
            doctorId: doctor.id,
            date: dateString,
            startTime: `${hour.toString().padStart(2, '0')}:00`,
            endTime: `${(hour + 1).toString().padStart(2, '0')}:00`,
            maxPatients: 3,
            maxCapacity: 3,
            bookedCount: Math.floor(Math.random() * 2), // Random booked count
            isAvailable: true,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }
      }
    });

    this.doctorSlotsSubject.next(sampleSlots);
    this.saveSlotsToDoctorSchedules(sampleSlots);
    console.log('✅ Created sample slots:', sampleSlots.length);
  }

  private saveSlotsToDoctorSchedules(slots: DoctorSlot[]): void {
    localStorage.setItem('doctorSchedules', JSON.stringify(slots));
  }

  private loadSampleAppointments(): void {
    try {
      const appointmentsJson = localStorage.getItem('appointments');
      if (appointmentsJson) {
        const appointments = JSON.parse(appointmentsJson) as Appointment[];
        this.appointmentsSubject.next(appointments);
        console.log('✅ Loaded appointments from localStorage:', appointments.length);
      } else {
        console.log('No appointments found in localStorage, creating sample data');
        this.createSampleAppointments();
      }
    } catch (error) {
      console.error('Error loading appointments from localStorage:', error);
      this.createSampleAppointments();
    }
  }

  private createSampleAppointments(): void {
    const sampleAppointments: Appointment[] = [
      {
        id: 'APT001',
        patientId: 'PAT001',
        patientName: 'John Doe',
        patientEmail: 'john.doe@email.com',
        patientPhone: '+1-555-0001',
        doctorId: 'DOC001',
        doctorName: 'Dr. Sarah Johnson',
        doctorSpecialization: 'Cardiology',
        slotId: 'slot_DOC001_2024-01-15_9',
        appointmentDate: '2024-01-15',
        appointmentTime: '09:00',
        duration: 60,
        purpose: 'Chest pain evaluation',
        status: AppointmentStatus.CONFIRMED,
        notes: 'Patient reports mild chest discomfort',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'APT002',
        patientId: 'PAT002',
        patientName: 'Jane Smith',
        patientEmail: 'jane.smith@email.com',
        patientPhone: '+1-555-0002',
        doctorId: 'DOC002',
        doctorName: 'Dr. Michael Chen',
        doctorSpecialization: 'Dermatology',
        slotId: 'slot_DOC002_2024-01-16_14',
        appointmentDate: '2024-01-16',
        appointmentTime: '14:00',
        duration: 60,
        purpose: 'Skin rash consultation',
        status: AppointmentStatus.PENDING,
        notes: 'New patient consultation',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    this.appointmentsSubject.next(sampleAppointments);
    localStorage.setItem('appointments', JSON.stringify(sampleAppointments));
    console.log('✅ Created sample appointments:', sampleAppointments.length);
  }

  private loadAppointmentsFromLocalStorage(): void {
    try {
      const appointmentsJson = localStorage.getItem('appointments');
      if (appointmentsJson) {
        const appointments = JSON.parse(appointmentsJson) as Appointment[];
        this.appointmentsSubject.next(appointments);
        console.log('✅ Loaded appointments from localStorage:', appointments.length);
      }
    } catch (error) {
      console.error('Error loading appointments from localStorage:', error);
    }
  }

  getMedicalCategories(): Observable<MedicalCategory[]> {
    const categories: MedicalCategory[] = [
      {
        id: 'cardiology',
        name: 'Cardiology',
        description: 'Heart and cardiovascular system',
        icon: 'heart',
        color: '#ff6b6b',
        specializations: ['Interventional Cardiology', 'Heart Failure', 'Electrophysiology']
      },
      {
        id: 'dermatology',
        name: 'Dermatology',
        description: 'Skin, hair, and nail conditions',
        icon: 'skin',
        color: '#4ecdc4',
        specializations: ['Cosmetic Dermatology', 'Skin Cancer', 'Pediatric Dermatology']
      },
      {
        id: 'pediatrics',
        name: 'Pediatrics',
        description: 'Child and adolescent health',
        icon: 'child',
        color: '#45b7d1',
        specializations: ['General Pediatrics', 'Pediatric Cardiology', 'Pediatric Neurology']
      },
      {
        id: 'neurology',
        name: 'Neurology',
        description: 'Brain and nervous system disorders',
        icon: 'brain',
        color: '#96ceb4',
        specializations: ['Stroke Neurology', 'Epilepsy', 'Movement Disorders']
      },
      {
        id: 'orthopedics',
        name: 'Orthopedics',
        description: 'Bones, joints, and musculoskeletal system',
        icon: 'bone',
        color: '#feca57',
        specializations: ['Joint Replacement', 'Sports Medicine', 'Spine Surgery']
      },
      {
        id: 'surgery',
        name: 'Surgery',
        description: 'Surgical procedures and operations',
        icon: 'scalpel',
        color: '#ff9ff3',
        specializations: ['General Surgery', 'Minimally Invasive Surgery', 'Trauma Surgery']
      },
      {
        id: 'gynecology',
        name: 'Gynecology',
        description: 'Women\'s reproductive health',
        icon: 'female',
        color: '#ff6b9d',
        specializations: ['Obstetrics', 'Gynecologic Oncology', 'Reproductive Endocrinology']
      },
      {
        id: 'psychiatry',
        name: 'Psychiatry',
        description: 'Mental health and behavioral disorders',
        icon: 'mind',
        color: '#a8e6cf',
        specializations: ['Child Psychiatry', 'Addiction Psychiatry', 'Forensic Psychiatry']
      },
      {
        id: 'radiology',
        name: 'Radiology',
        description: 'Medical imaging and diagnostics',
        icon: 'scan',
        color: '#dda0dd',
        specializations: ['Diagnostic Radiology', 'Interventional Radiology', 'Nuclear Medicine']
      },
      {
        id: 'oncology',
        name: 'Oncology',
        description: 'Cancer treatment and management',
        icon: 'cancer',
        color: '#ff8a80',
        specializations: ['Medical Oncology', 'Radiation Oncology', 'Surgical Oncology']
      }
    ];

    // Make sure every hospital department can be filtered on, even ones without details above
    const known = new Set(categories.map(c => c.name));
    for (const name of DEPARTMENTS) {
      if (!known.has(name)) {
        categories.push({
          id: name.toLowerCase().replace(/\s+/g, '-'),
          name,
          description: name,
          icon: 'stethoscope',
          color: '#0d9488',
          specializations: []
        });
      }
    }
    categories.sort((a, b) => a.name.localeCompare(b.name));

    return of(categories);
  }

  getAllDoctors(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(`${this.apiUrl}/doctor/all`, { headers: this.getAuthHeaders() });
  }

  getDoctorsByCategory(categoryId: string): Observable<Doctor[]> {
    return this.doctors$.pipe(
      map(doctors => doctors.filter(doctor => doctor.specialization.toLowerCase() === categoryId.toLowerCase()))
    );
  }

  getDoctorById(doctorId: string): Observable<Doctor | null> {
    return this.doctors$.pipe(
      map(doctors => doctors.find(doctor => doctor.id === doctorId) || null)
    );
  }

  // Updated to use new organized backend endpoints
  getDoctorSlots(doctorId: string): Observable<DoctorSlot[]> {
    return this.http.get<DoctorSlot[]>(`${this.apiUrl}/doctor/slots/${doctorId}`, { headers: this.getAuthHeaders() }).pipe(
      tap(slots => console.log('✅ Retrieved doctor slots from backend:', slots.length)),
      catchError(error => {
        console.error('❌ Error getting doctor slots:', error);
        return throwError(() => error);
      })
    );
  }

  // Get doctor slots for a specific date (for guest access)
  getDoctorSlotsByDate(doctorId: string, date: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/public/doctor/slots/${doctorId}/date/${date}`).pipe(
      tap(slots => console.log('✅ Retrieved doctor slots for date from backend:', slots.length)),
      catchError(error => {
        console.error('❌ Error getting doctor slots for date:', error);
        return throwError(() => error);
      })
    );
  }

  // Updated to use new organized backend endpoints
  getWeeklySchedule(doctorId: string, weekStartDate: string, weekEndDate: string): Observable<WeeklySchedule> {
    console.log(`🔄 Fetching weekly schedule for doctor: ${doctorId}`);
    console.log(`📅 Date range: ${weekStartDate} (Sun) to ${weekEndDate} (Sat)`);

    return this.http.get<WeeklySchedule>(
      `${this.apiUrl}/doctor/schedule/${doctorId}/weekly?startDate=${weekStartDate}&endDate=${weekEndDate}`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      map(weeklySchedule => {
        // Ensure the schedule uses our exact date range
        const updatedSchedule = {
          ...weeklySchedule,
          weekStartDate: weekStartDate,
          weekEndDate: weekEndDate
        };
        console.log('📊 Weekly schedule from backend:', updatedSchedule);
        console.log('📅 Daily slots breakdown:', updatedSchedule.dailySlots);
        return updatedSchedule;
      }),
      tap(schedule => console.log('✅ Retrieved weekly schedule from backend:', Object.keys(schedule.dailySlots).length, 'days')),
      catchError(error => {
        console.error('❌ Error getting weekly schedule:', error);
        console.error('❌ Error details:', error.status, error.message);
        return throwError(() => error);
      })
    );
  }

  private getWeeklyScheduleFromLocalStorage(doctorId: string, weekStartDate: string): Observable<WeeklySchedule> {
    const slots = this.doctorSlotsSubject.value.filter(slot => slot.doctorId === doctorId);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 6);

    const weekSlots = slots.filter(slot => {
      const slotDate = new Date(slot.date);
      return slotDate >= new Date(weekStartDate) && slotDate <= weekEndDate;
    });

    const weeklySchedule: WeeklySchedule = {
      doctorId,
      weekStartDate,
      weekEndDate: weekEndDate.toISOString().split('T')[0],
      dailySlots: {}
    };

    // Group slots by date
    weekSlots.forEach(slot => {
      if (!weeklySchedule.dailySlots[slot.date]) {
        weeklySchedule.dailySlots[slot.date] = [];
      }
      weeklySchedule.dailySlots[slot.date].push(slot);
    });

    return of(weeklySchedule);
  }

  // Updated to use new organized backend endpoints
  getAvailableSlots(doctorId: string, date: string): Observable<SlotAvailability> {
    return this.http.get<DoctorSlot[]>(`${this.apiUrl}/doctor/slots/${doctorId}/available/${date}`, { headers: this.getAuthHeaders() }).pipe(
      map(slots => {
        const availableSlots = slots.filter(slot =>
          slot.isAvailable &&
          slot.bookedCount < slot.maxPatients &&
          !this.isDateInPast(slot.date) &&
          this.isDateWithinBookingWindow(slot.date)
        );

        return {
          date,
          slots: availableSlots.map(slot => ({
            slotId: slot.id,
            startTime: slot.startTime,
            endTime: slot.endTime,
            maxPatients: slot.maxPatients,
            bookedCount: slot.bookedCount,
            isAvailable: slot.isAvailable
          }))
        };
      }),
      tap(availability => console.log('✅ Retrieved available slots from backend:', availability.slots.length)),
      catchError(error => {
        console.error('❌ Error getting available slots:', error);
        return throwError(() => error);
      })
    );
  }

  private getAvailableSlotsFromLocalStorage(doctorId: string, date: string): Observable<SlotAvailability> {
    const slots = this.doctorSlotsSubject.value.filter(slot =>
      slot.doctorId === doctorId &&
      slot.date === date
    );

    const availableSlots = slots.filter(slot =>
      slot.isAvailable &&
      slot.bookedCount < slot.maxPatients &&
      !this.isDateInPast(slot.date) &&
      this.isDateWithinBookingWindow(slot.date)
    );

    return of({
      date,
      slots: availableSlots.map(slot => ({
        slotId: slot.id,
        startTime: slot.startTime,
        endTime: slot.endTime,
        maxPatients: slot.maxPatients,
        bookedCount: slot.bookedCount,
        isAvailable: slot.isAvailable
      }))
    });
  }

  private isDateInPast(date: string): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const slotDate = new Date(date);
    return slotDate < today;
  }

  private isDateWithinBookingWindow(date: string): boolean {
    const today = new Date();
    const slotDate = new Date(date);
    const daysDifference = Math.ceil((slotDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysDifference >= 0 && daysDifference <= 30; // Allow booking up to 30 days in advance
  }

  // Replace bookAppointment to use backend
  bookAppointment(request: BookingRequest): Observable<Appointment> {
    const currentUser = this.authService.currentUserValue;
    if (!currentUser) {
      return throwError(() => new Error('User not authenticated'));
    }
    // Validate booking request
    if (!request.doctorId || !request.slotId || !request.purpose) {
      return throwError(() => new Error('Missing required booking information'));
    }
    // Only send required fields to backend
    const payload = {
      doctorId: request.doctorId,
      slotId: request.slotId,
      purpose: request.purpose,
      notes: request.notes || '',
      insuranceProvider: request.insuranceProvider || null,
      patientIdNumber: request.patientIdNumber || null
    };
    return this.http.post<any>(`${this.apiUrl}/patient/appointments/book`, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      map(res => res.appointment),
      catchError(error => {
        console.error('❌ Error booking appointment:', error);
        return throwError(() => error);
      })
    );
  }

  // Updated to use new organized backend endpoints
  getAllAppointments(): Observable<Appointment[]> {
    // If the user is an admin, fetch from the backend admin endpoint
    const currentUser = this.authService.currentUserValue;
    if (currentUser && currentUser.role === 'ADMIN') {
      return this.http.get<Appointment[]>(`${this.apiUrl}/admin/appointments`, { headers: this.getAuthHeaders() }).pipe(
        tap(appointments => console.log('✅ Retrieved all appointments from backend (admin):', appointments.length)),
        catchError(error => {
          console.error('❌ Error getting all appointments (admin):', error);
          return throwError(() => error);
        })
      );
    }
    // Otherwise, fallback to local observable
    return this.appointments$;
  }

  forceRefreshAppointments(): void {
    const appointments = this.getAppointmentsFromLocalStorage();
    this.appointmentsSubject.next(appointments);
  }

  refreshSlotsFromLocalStorage(): void {
    try {
      const slotsJson = localStorage.getItem('doctorSchedules');
      if (slotsJson) {
        const slots = JSON.parse(slotsJson) as DoctorSlot[];
        this.doctorSlotsSubject.next(slots);
        console.log('✅ Refreshed slots from localStorage:', slots.length);
      }
    } catch (error) {
      console.error('Error refreshing slots from localStorage:', error);
    }
  }

  forceRefreshSlots(): void {
    this.refreshSlotsFromLocalStorage();
  }

  forceSlotUIUpdate(): void {
    this.slotUpdateSubject.next(true);
    setTimeout(() => {
      this.slotUpdateSubject.next(false);
    }, 100);
  }

  refreshSlotAvailability(): void {
    this.forceSlotUIUpdate();
    this.refreshSlotsFromLocalStorage();
  }

  // Updated to use new organized backend endpoints
  createDoctorSlot(doctorId: string, slot: Omit<DoctorSlot, 'id' | 'createdAt' | 'updatedAt'>): Observable<DoctorSlot> {
    const slotData = {
      doctorId: slot.doctorId,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      maxPatients: slot.maxPatients,
      maxCapacity: slot.maxCapacity,
      bookedCount: slot.bookedCount,
      isAvailable: slot.isAvailable
    };

    return this.http.post<DoctorSlot>(`${this.apiUrl}/doctor/slots`, slotData, { headers: this.getAuthHeaders() }).pipe(
      tap(newSlot => {
        console.log('✅ Doctor slot created in backend:', newSlot);
        this.addSlotToLocalStorage(newSlot);
      }),
      catchError(error => {
        console.error('❌ Error creating doctor slot:', error);
        return throwError(() => error);
      })
    );
  }

  // Updated to use new organized backend endpoints
  updateDoctorSlot(slotId: string, updates: Partial<DoctorSlot>): Observable<DoctorSlot> {
    return this.http.put<DoctorSlot>(`${this.apiUrl}/doctor/slots/${slotId}`, updates, { headers: this.getAuthHeaders() }).pipe(
      tap(updatedSlot => {
        console.log('✅ Doctor slot updated in backend:', updatedSlot);
        this.updateSlotInLocalStorage(updatedSlot);
      }),
      catchError(error => {
        console.error('❌ Error updating doctor slot:', error);
        return throwError(() => error);
      })
    );
  }

  // Updated to use new organized backend endpoints
  deleteDoctorSlot(slotId: string): Observable<boolean> {
    return this.http.delete<any>(`${this.apiUrl}/doctor/slots/${slotId}`, { headers: this.getAuthHeaders() }).pipe(
      tap(() => {
        console.log('✅ Doctor slot deleted from backend');
        this.removeSlotFromLocalStorage(slotId);
      }),
      map(() => true),
      catchError(error => {
        console.error('❌ Error deleting doctor slot:', error);
        return throwError(() => error);
      })
    );
  }

  private addSlotToLocalStorage(slot: DoctorSlot): void {
    const currentSlots = this.doctorSlotsSubject.value;
    currentSlots.push(slot);
    this.doctorSlotsSubject.next(currentSlots);
    this.saveSlotsToDoctorSchedules(currentSlots);
    this.notifySlotUpdate();
  }

  private updateSlotInLocalStorage(updatedSlot: DoctorSlot): void {
    const currentSlots = this.doctorSlotsSubject.value;
    const index = currentSlots.findIndex(slot => slot.id === updatedSlot.id);

    if (index !== -1) {
      currentSlots[index] = updatedSlot;
      this.doctorSlotsSubject.next(currentSlots);
      this.saveSlotsToDoctorSchedules(currentSlots);
      this.notifySlotUpdate();
    }
  }

  private removeSlotFromLocalStorage(slotId: string): void {
    const currentSlots = this.doctorSlotsSubject.value;
    const filteredSlots = currentSlots.filter(slot => slot.id !== slotId);
    this.doctorSlotsSubject.next(filteredSlots);
    this.saveSlotsToDoctorSchedules(filteredSlots);
    this.notifySlotUpdate();
  }

  createInitialDataIfNeeded(): void {
    const doctors = this.doctorsSubject.value;
    if (doctors.length === 0) {
      console.log('No doctors found, creating initial data...');
      this.ensureDoctorSchedulesExist();
    }
  }

  private ensureDoctorSchedulesExist(): void {
    const doctors = this.doctorsSubject.value;
    if (doctors.length === 0) {
      this.createSampleDoctors();
    }

    const slots = this.doctorSlotsSubject.value;
    if (slots.length === 0) {
      this.createSampleSlots();
    }
  }

  private createSampleDoctors(): void {
    const sampleDoctors: Doctor[] = [
      {
        id: 'DOC001',
        name: 'Dr. Sarah Johnson',
        specialization: 'Cardiology',
        email: 'sarah.johnson@hospital.com',
        phone: '+1-555-0101',
        experience: 15,
        department: 'Cardiology',
        licenseNumber: 'MD123456',
        consultationFee: 200,
        profileImage: undefined,
        isActive: true,
        gender: 'Female',
        languages: ['English', 'Spanish'],
        qualification: 'MBBS, MD - Cardiology',
        location: 'New York',
        rating: 4.8,
        totalReviews: 156,
        slots: []
      },
      {
        id: 'DOC002',
        name: 'Dr. Michael Chen',
        specialization: 'Dermatology',
        email: 'michael.chen@hospital.com',
        phone: '+1-555-0102',
        experience: 12,
        department: 'Dermatology',
        licenseNumber: 'MD789012',
        consultationFee: 180,
        profileImage: undefined,
        isActive: true,
        gender: 'Male',
        languages: ['English', 'Mandarin'],
        qualification: 'MBBS, MD - Dermatology',
        location: 'Los Angeles',
        rating: 4.6,
        totalReviews: 89,
        slots: []
      }
    ];

    this.doctorsSubject.next(sampleDoctors);
    localStorage.setItem('doctors', JSON.stringify(sampleDoctors));
    console.log('✅ Created sample doctors:', sampleDoctors.length);
  }

  private getAppointmentsFromLocalStorage(): Appointment[] {
    try {
      const appointmentsJson = localStorage.getItem('appointments');
      return appointmentsJson ? JSON.parse(appointmentsJson) : [];
    } catch (error) {
      console.error('Error loading appointments from localStorage:', error);
      return [];
    }
  }

  updateAppointmentStatus(appointmentId: string, status: AppointmentStatus): Observable<boolean> {
    const currentUser = this.authService.currentUserValue;
    
    if (currentUser && (currentUser.role === 'ADMIN' || currentUser.role === 'DOCTOR')) {
      // Call backend endpoint for admin or doctor
      const endpoint = currentUser.role === 'ADMIN' 
        ? `${this.apiUrl}/admin/appointments/${appointmentId}/status`
        : `${this.apiUrl}/doctor/appointments/${appointmentId}/status`;
      
      return this.http.put<any>(
        endpoint,
        { status },
        { headers: this.getAuthHeaders() }
      ).pipe(
        map(() => true),
        catchError(error => {
          console.error(`❌ Error updating appointment status (${currentUser.role}):`, error);
          return throwError(() => error);
        })
      );
    }
    
    // Fallback: local update (for patients or when backend is unavailable)
    const appointments = this.appointmentsSubject.value;
    const appointmentIndex = appointments.findIndex(apt => apt.id === appointmentId);

    if (appointmentIndex === -1) {
      return throwError(() => new Error('Appointment not found'));
    }

    const appointment = appointments[appointmentIndex];
    const previousStatus = appointment.status;

    appointment.status = status;
    appointment.updatedAt = new Date();

    appointments[appointmentIndex] = appointment;
    this.appointmentsSubject.next(appointments);
    localStorage.setItem('appointments', JSON.stringify(appointments));

    // Update slot booked count if status changed
    if (previousStatus !== status) {
      if (status === AppointmentStatus.CANCELLED || status === AppointmentStatus.NO_SHOW) {
        this.decreaseSlotBookedCount(appointment.slotId);
      } else if (status === AppointmentStatus.CONFIRMED && previousStatus === AppointmentStatus.PENDING) {
        // Slot count remains the same for confirmation
      }
    }

    console.log(`✅ Appointment status updated to ${status}:`, appointmentId);
    return of(true);
  }

  private decreaseSlotBookedCount(slotId: string): void {
    const slots = this.doctorSlotsSubject.value;
    const slotIndex = slots.findIndex(slot => slot.id === slotId);

    if (slotIndex !== -1) {
      const slot = slots[slotIndex];
      slot.bookedCount = Math.max(0, slot.bookedCount - 1);
      slot.updatedAt = new Date();

      slots[slotIndex] = slot;
      this.doctorSlotsSubject.next(slots);
      this.saveSlotsToDoctorSchedules(slots);
      this.updateSlotInDoctorSchedules(slot);
    }
  }

  private updateSlotInDoctorSchedules(slot: any): void {
    try {
      const schedulesJson = localStorage.getItem('doctorSchedules');
      if (schedulesJson) {
        const schedules = JSON.parse(schedulesJson);
        const slotIndex = schedules.findIndex((s: any) => s.id === slot.id);

        if (slotIndex !== -1) {
          schedules[slotIndex] = slot;
          localStorage.setItem('doctorSchedules', JSON.stringify(schedules));
        }
      }
    } catch (error) {
      console.error('Error updating slot in doctor schedules:', error);
    }
  }

  private updateSlotBookedCount(slotId: string, change: number): void {
    const slots = this.doctorSlotsSubject.value;
    const slotIndex = slots.findIndex(slot => slot.id === slotId);

    if (slotIndex !== -1) {
      const slot = slots[slotIndex];
      slot.bookedCount = Math.max(0, Math.min(slot.maxPatients, slot.bookedCount + change));
      slot.updatedAt = new Date();

      slots[slotIndex] = slot;
      this.doctorSlotsSubject.next(slots);
      this.saveSlotsToDoctorSchedules(slots);
      this.updateSlotInDoctorSchedules(slot);
    }
  }

  approveAppointment(appointmentId: string): Observable<boolean> {
    return this.updateAppointmentStatus(appointmentId, AppointmentStatus.CONFIRMED);
  }

  cancelAppointment(appointmentId: string): Observable<boolean> {
    const currentUser = this.authService.currentUserValue;
    if (currentUser && currentUser.role === 'ADMIN') {
      // Admin endpoint
      return this.http.put<any>(
        `${this.apiUrl}/admin/appointments/${appointmentId}/status`,
        { status: 'CANCELLED' },
        { headers: this.getAuthHeaders() }
      ).pipe(
        map(() => true),
        catchError(error => {
          console.error('❌ Error cancelling appointment (admin):', error);
          return throwError(() => error);
        })
      );
    } else if (currentUser && currentUser.role === 'PATIENT') {
      // Patient endpoint
      return this.http.put<any>(
        `${this.apiUrl}/patient/appointments/${appointmentId}/status`,
        { status: 'CANCELLED' },
        { headers: this.getAuthHeaders() }
      ).pipe(
        map(() => true),
        catchError(error => {
          console.error('❌ Error cancelling appointment (patient):', error);
          return throwError(() => error);
        })
      );
    }
    // Optionally, handle other roles or fallback
    return throwError(() => new Error('User not authorized to cancel appointment'));
  }

  // Replace getPatientAppointments to use backend
  getPatientAppointments(patientId: string): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.apiUrl}/patient/appointments/${patientId}`, {
      headers: this.getAuthHeaders()
    });
  }

  // Get appointments for a specific doctor
  getDoctorAppointments(doctorId: string): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.apiUrl}/doctor/appointments/${doctorId}`, {
      headers: this.getAuthHeaders()
    });
  }

  refreshDoctorsFromLocalStorage(): void {
    this.loadDoctorsFromLocalStorage();
  }

  debugLocalStorageState(): void {
    console.log('🔍 Debugging localStorage state...');

    const doctors = this.doctorsSubject.value;
    const slots = this.doctorSlotsSubject.value;
    const appointments = this.appointmentsSubject.value;

    console.log('Doctors:', doctors.length);
    console.log('Slots:', slots.length);
    console.log('Appointments:', appointments.length);

    // Check for data consistency
    const slotDoctorIds = new Set(slots.map(slot => slot.doctorId));
    const appointmentDoctorIds = new Set(appointments.map(apt => apt.doctorId));
    const appointmentSlotIds = new Set(appointments.map(apt => apt.slotId));

    console.log('Unique doctor IDs in slots:', slotDoctorIds.size);
    console.log('Unique doctor IDs in appointments:', appointmentDoctorIds.size);
    console.log('Unique slot IDs in appointments:', appointmentSlotIds.size);

    // Check for orphaned data
    const orphanedSlots = slots.filter(slot => !doctors.some(doctor => doctor.id === slot.doctorId));
    const orphanedAppointments = appointments.filter(apt => !doctors.some(doctor => doctor.id === apt.doctorId));

    console.log('Orphaned slots:', orphanedSlots.length);
    console.log('Orphaned appointments:', orphanedAppointments.length);
  }

  consolidateAppointmentStorage(): void {
    console.log('🔧 Consolidating appointment storage...');

    // Remove duplicate appointments
    const appointments = this.appointmentsSubject.value;
    const uniqueAppointments = appointments.filter((appointment, index, self) =>
      index === self.findIndex(apt => apt.id === appointment.id)
    );

    if (uniqueAppointments.length !== appointments.length) {
      console.log(`Removed ${appointments.length - uniqueAppointments.length} duplicate appointments`);
      this.appointmentsSubject.next(uniqueAppointments);
      localStorage.setItem('appointments', JSON.stringify(uniqueAppointments));
    }

    // Remove orphaned appointments (no corresponding doctor or slot)
    const doctors = this.doctorsSubject.value;
    const slots = this.doctorSlotsSubject.value;

    const validAppointments = uniqueAppointments.filter(appointment => {
      const hasDoctor = doctors.some(doctor => doctor.id === appointment.doctorId);
      const hasSlot = slots.some(slot => slot.id === appointment.slotId);
      return hasDoctor && hasSlot;
    });

    if (validAppointments.length !== uniqueAppointments.length) {
      console.log(`Removed ${uniqueAppointments.length - validAppointments.length} orphaned appointments`);
      this.appointmentsSubject.next(validAppointments);
      localStorage.setItem('appointments', JSON.stringify(validAppointments));
    }

    console.log('✅ Appointment storage consolidation completed');
  }

  resetSlotBookedCounts(): void {
    console.log('🔄 Resetting slot booked counts...');

    const slots = this.doctorSlotsSubject.value;
    let resetCount = 0;

    slots.forEach(slot => {
      const realBookedCount = this.getRealTimeBookedCountFromService(slot.id);
      if (slot.bookedCount !== realBookedCount) {
        slot.bookedCount = realBookedCount;
        slot.updatedAt = new Date();
        resetCount++;
      }
    });

    if (resetCount > 0) {
      this.doctorSlotsSubject.next(slots);
      this.saveSlotsToDoctorSchedules(slots);
      console.log(`✅ Reset ${resetCount} slot booked counts`);
    } else {
      console.log('✅ No slot booked counts needed resetting');
    }
  }

  private getRealTimeBookedCountFromService(slotId: string): number {
    const appointments = this.appointmentsSubject.value;
    return appointments.filter(apt =>
      apt.slotId === slotId &&
      (apt.status === AppointmentStatus.CONFIRMED || apt.status === AppointmentStatus.PENDING)
    ).length;
  }

  private createFallbackSlot(request: BookingRequest): { slot: any, date: string } | null {
    // Create a fallback slot if the requested slot is not available
    const fallbackSlot: DoctorSlot = {
      id: `fallback_${Date.now()}`,
      doctorId: request.doctorId,
      date: new Date().toISOString().split('T')[0], // Today's date
      startTime: '09:00',
      endTime: '10:00',
      maxPatients: 1,
      maxCapacity: 1,
      bookedCount: 0,
      isAvailable: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    return { slot: fallbackSlot, date: fallbackSlot.date };
  }

  private addOneHour(time: string): string {
    const [hours, minutes] = time.split(':').map(Number);
    const newHours = (hours + 1) % 24;
    return `${newHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  private notifySlotUpdate(): void {
    this.slotUpdateSubject.next(true);
    setTimeout(() => {
      this.slotUpdateSubject.next(false);
    }, 100);
  }

  private getLocalDateString(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  // Request appointment reschedule
  requestAppointmentReschedule(appointmentId: string, rescheduleData: {
    newAppointmentDate: string;
    newAppointmentTime: string;
    reason: string;
  }): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/test/reschedule/${appointmentId}`,
      rescheduleData,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(response => console.log('✅ Reschedule request submitted:', response)),
      catchError(error => {
        console.error('❌ Error requesting appointment reschedule:', error);
        return throwError(() => error);
      })
    );
  }

  // Get patient's reschedule requests
  getPatientRescheduleRequests(patientId: string): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/patient/reschedule-requests/${patientId}`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(requests => console.log('✅ Retrieved reschedule requests:', requests.length)),
      catchError(error => {
        console.error('❌ Error getting reschedule requests:', error);
        return throwError(() => error);
      })
    );
  }

  // Get all reschedule requests (admin only)
  getAllRescheduleRequests(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/admin/reschedule-requests`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(requests => console.log('✅ Retrieved all reschedule requests:', requests.length)),
      catchError(error => {
        console.error('❌ Error getting all reschedule requests:', error);
        return throwError(() => error);
      })
    );
  }

  // Approve reschedule request (admin only)
  approveRescheduleRequest(appointmentId: string): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/admin/reschedule-requests/${appointmentId}/approve`,
      {},
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(response => console.log('✅ Reschedule request approved:', response)),
      catchError(error => {
        console.error('❌ Error approving reschedule request:', error);
        return throwError(() => error);
      })
    );
  }

  // Reject reschedule request (admin only)
  rejectRescheduleRequest(appointmentId: string, rejectionReason: string): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/admin/reschedule-requests/${appointmentId}/reject`,
      { rejectionReason },
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(response => console.log('✅ Reschedule request rejected:', response)),
      catchError(error => {
        console.error('❌ Error rejecting reschedule request:', error);
        return throwError(() => error);
      })
    );
  }

  // Make slot unavailable (for doctors)
  makeSlotUnavailable(slotId: string, reason: string): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/doctor/slots/${slotId}/unavailable`,
      { reason },
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(response => console.log('✅ Slot made unavailable:', response)),
      catchError(error => {
        console.error('❌ Error making slot unavailable:', error);
        return throwError(() => error);
      })
    );
  }

  // Get doctors by specialization (for reassignment)
  getDoctorsBySpecialization(specialization: string, excludeDoctorId?: string): Observable<any[]> {
    let url = `${this.apiUrl}/doctor/specialization/${specialization}`;
    if (excludeDoctorId) {
      url += `?excludeDoctorId=${excludeDoctorId}`;
    }
    
    return this.http.get<any[]>(url, { headers: this.getAuthHeaders() }).pipe(
      tap(doctors => console.log('✅ Retrieved doctors by specialization:', doctors.length)),
      catchError(error => {
        console.error('❌ Error getting doctors by specialization:', error);
        return throwError(() => error);
      })
    );
  }

  // Get available slots for doctor reassignment
  getAvailableSlotsForReassignment(doctorId: string, date: string): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/doctor/slots/${doctorId}/reassignment/${date}`,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(slots => console.log('✅ Retrieved available slots for reassignment:', slots.length)),
      catchError(error => {
        console.error('❌ Error getting available slots for reassignment:', error);
        return throwError(() => error);
      })
    );
  }

  // Change appointment doctor (admin only)
  changeAppointmentDoctor(appointmentId: string, data: {
    newDoctorId: string;
    newSlotId: string;
    reason: string;
  }): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/admin/appointments/${appointmentId}/change-doctor`,
      data,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(response => console.log('✅ Appointment doctor changed:', response)),
      catchError(error => {
        console.error('❌ Error changing appointment doctor:', error);
        return throwError(() => error);
      })
    );
  }

  // Reassign appointment to similar doctor (admin only)
  reassignAppointmentToSimilarDoctor(appointmentId: string, reason: string): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/admin/appointments/${appointmentId}/reassign`,
      { reason },
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(response => console.log('✅ Appointment reassigned to similar doctor:', response)),
      catchError(error => {
        console.error('❌ Error reassigning appointment:', error);
        return throwError(() => error);
      })
    );
  }

  // Change appointment date directly (for patients)
  changeAppointmentDate(appointmentId: string, data: {
    newDate: string;
    newTime: string;
    reason?: string;
  }): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/patient/appointments/${appointmentId}/change-date`,
      data,
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(response => console.log('✅ Appointment date changed:', response)),
      catchError(error => {
        console.error('❌ Error changing appointment date:', error);
        return throwError(() => error);
      })
    );
  }
}
