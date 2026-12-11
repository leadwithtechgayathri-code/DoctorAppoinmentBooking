
// doctor-management.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../../core/services/admin.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';
import { DEPARTMENTS } from '../../../../core/constants/departments';

interface Doctor {
  id: string;
  doctorId?: string;
  user_id?: string;
  name: string;
  full_name?: string;
  email: string;
  phone?: string;
  contact_number?: string;
  department: string;
  qualification?: string;
  experience?: number;
  gender?: string;
  joiningMonth?: number;
  joiningYear?: number;
  languages?: string;
  licenceKey?: string;
  licence_key?: string;
  schedule?: string;
  status: 'active' | 'inactive' | 'pending';
  avatar?: string;
  profileImage?: string;
  createdBy?: string;
  created_at?: string;
  createdAt?: string;
  updatedAt?: string;
  availableSlots?: number;
}

@Component({
  selector: 'app-doctor-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctor-management.component.html',
  styleUrls: ['./doctor-management.component.css']
})
export class DoctorManagementComponent implements OnInit {
  doctors: Doctor[] = [];
  filteredDoctors: Doctor[] = [];
  currentPage = 1;
  doctorsPerPage = 10;
  searchTerm = '';
  selectedStatus = 'all';
  isLoading = false;
  errorMessage = '';

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  showViewModal = false;
  showForm = false;
  showCredentialsModal = false;
  showUpdateConfirmModal = false;
  showCancelConfirmModal = false;

  selectedDoctor: Doctor | null = null;
  doctorToDelete: Doctor | null = null;
  viewingDoctor: Doctor | null = null;
  newDoctorCredentials: any = null;

  // Form states
  isEditing = false;
  isFormValid = false;
  currentDoctor: any = {};
  confirmPassword = '';
  avatarFileName = '';

  // Form validation properties
  nameError = '';
  emailError = '';
  phoneError = '';
  passwordError = '';
  confirmPasswordError = '';
  departmentError = '';

  // Form data
  newDoctor = {
    name: '',
    email: '',
    password: '',
    full_name: '',
    qualification: '',
    experience: 0,
    contact_number: '',
    department: '',
    gender: '',
    joiningMonth: 1,
    joiningYear: new Date().getFullYear(),
    languages: '',
    licence_key: '',
    schedule: ''
  };

  editDoctor = {
    name: '',
    email: '',
    full_name: '',
    qualification: '',
    experience: 0,
    contact_number: '',
    department: '',
    gender: '',
    joiningMonth: 1,
    joiningYear: new Date().getFullYear(),
    languages: '',
    licence_key: '',
    schedule: '',
    status: 'active'
  };

  // Data arrays
  departments = [...DEPARTMENTS];

  genderOptions = ['Male', 'Female', 'Other'];
  language = ['English', 'Hindi', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 'Arabic', 'Russian', 'Portuguese', 'Italian', 'Korean', 'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Polish', 'Czech', 'Hungarian', 'Romanian', 'Bulgarian', 'Croatian', 'Slovak', 'Slovenian', 'Estonian', 'Latvian', 'Lithuanian', 'Greek', 'Turkish', 'Hebrew', 'Thai', 'Vietnamese', 'Indonesian', 'Malay', 'Filipino', 'Bengali', 'Urdu', 'Persian', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Gujarati', 'Marathi', 'Punjabi', 'Odia', 'Assamese', 'Kashmiri', 'Sindhi', 'Konkani', 'Manipuri', 'Bodo', 'Santhali', 'Nepali', 'Sinhala', 'Burmese', 'Khmer', 'Lao', 'Mongolian', 'Tibetan', 'Uyghur', 'Kazakh', 'Kyrgyz', 'Tajik', 'Turkmen', 'Uzbek', 'Azerbaijani', 'Georgian', 'Armenian', 'Moldovan', 'Belarusian', 'Ukrainian', 'Serbian', 'Bosnian', 'Montenegrin', 'Macedonian', 'Albanian', 'Icelandic', 'Faroese', 'Greenlandic', 'Sami', 'Basque', 'Catalan', 'Galician', 'Welsh', 'Irish', 'Scottish Gaelic', 'Cornish', 'Breton', 'Manx', 'Frisian', 'Luxembourgish', 'Romansh', 'Ladin', 'Friulian', 'Sardinian', 'Corsican', 'Occitan', 'Provençal', 'Walloon', 'Picard', 'Norman', 'Jèrriais', 'Guernésiais', 'Sercquiais', 'Auregnais', 'Sarkese', 'Alderney French', 'Bailiwick French', 'Channel Island French', 'Isle of Man French', 'Isle of Man English', 'Isle of Man Gaelic', 'Isle of Man Norse', 'Isle of Man Welsh', 'Isle of Man Cornish', 'Isle of Man Breton', 'Isle of Man Frisian', 'Isle of Man Luxembourgish', 'Isle of Man Romansh', 'Isle of Man Ladin', 'Isle of Man Friulian', 'Isle of Man Sardinian', 'Isle of Man Corsican', 'Isle of Man Occitan', 'Isle of Man Provençal', 'Isle of Man Walloon', 'Isle of Man Picard', 'Isle of Man Norman', 'Isle of Man Jèrriais', 'Isle of Man Guernésiais', 'Isle of Man Sercquiais', 'Isle of Man Auregnais', 'Isle of Man Sarkese', 'Isle of Man Alderney French', 'Isle of Man Bailiwick French', 'Isle of Man Channel Island French'];

  // Department-specific qualifications
  departmentQualifications: string[] = [];

  // Qualification mappings by department
  private qualificationMappings: { [key: string]: string[] } = {
    'Cardiology': [
      'MBBS, MD - Cardiology',
      'MBBS, DM - Cardiology',
      'MBBS, MD - Internal Medicine, DM - Cardiology',
      'MBBS, MD - General Medicine, DM - Cardiology',
      'MBBS, MD - Pediatrics, DM - Pediatric Cardiology',
      'MBBS, MD - Anesthesiology, DM - Cardiac Anesthesiology',
      'MBBS, MD - Radiology, DM - Cardiac Imaging',
      'MBBS, MD - Surgery, MCh - Cardiothoracic Surgery',
      'MBBS, MD - Emergency Medicine, Fellowship in Cardiology',
      'MBBS, MD - Family Medicine, Fellowship in Cardiology'
    ],
    'Pediatrics': [
      'MBBS, MD - Pediatrics',
      'MBBS, MD - Pediatrics, DM - Pediatric Cardiology',
      'MBBS, MD - Pediatrics, DM - Pediatric Neurology',
      'MBBS, MD - Pediatrics, DM - Pediatric Nephrology',
      'MBBS, MD - Pediatrics, DM - Pediatric Gastroenterology',
      'MBBS, MD - Pediatrics, DM - Pediatric Endocrinology',
      'MBBS, MD - Pediatrics, DM - Pediatric Hematology',
      'MBBS, MD - Pediatrics, DM - Pediatric Oncology',
      'MBBS, MD - Pediatrics, DM - Pediatric Pulmonology',
      'MBBS, MD - Pediatrics, DM - Pediatric Rheumatology',
      'MBBS, MD - Pediatrics, DM - Pediatric Immunology',
      'MBBS, MD - Pediatrics, DM - Pediatric Infectious Diseases',
      'MBBS, MD - Pediatrics, DM - Pediatric Emergency Medicine',
      'MBBS, MD - Pediatrics, DM - Pediatric Critical Care',
      'MBBS, MD - Pediatrics, DM - Pediatric Surgery',
      'MBBS, MD - Pediatrics, DM - Pediatric Anesthesiology'
    ],
    'Neurology': [
      'MBBS, MD - Neurology',
      'MBBS, MD - Internal Medicine, DM - Neurology',
      'MBBS, MD - Pediatrics, DM - Pediatric Neurology',
      'MBBS, MD - Psychiatry, DM - Neurology',
      'MBBS, MD - General Medicine, DM - Neurology',
      'MBBS, MD - Emergency Medicine, DM - Neurology',
      'MBBS, MD - Family Medicine, DM - Neurology',
      'MBBS, MD - Anesthesiology, DM - Neuroanesthesiology',
      'MBBS, MD - Radiology, DM - Neuroradiology',
      'MBBS, MD - Surgery, MCh - Neurosurgery',
      'MBBS, MD - Pathology, DM - Neuropathology',
      'MBBS, MD - Physiology, DM - Neurophysiology'
    ],
    'Orthopedics': [
      'MBBS, MS - Orthopedics',
      'MBBS, MS - Orthopedics, MCh - Orthopedics',
      'MBBS, MS - Orthopedics, Fellowship in Joint Replacement',
      'MBBS, MS - Orthopedics, Fellowship in Spine Surgery',
      'MBBS, MS - Orthopedics, Fellowship in Sports Medicine',
      'MBBS, MS - Orthopedics, Fellowship in Pediatric Orthopedics',
      'MBBS, MS - Orthopedics, Fellowship in Trauma Surgery',
      'MBBS, MS - Orthopedics, Fellowship in Hand Surgery',
      'MBBS, MS - Orthopedics, Fellowship in Foot and Ankle Surgery',
      'MBBS, MS - Orthopedics, Fellowship in Shoulder Surgery',
      'MBBS, MS - Orthopedics, Fellowship in Knee Surgery',
      'MBBS, MS - Orthopedics, Fellowship in Hip Surgery',
      'MBBS, MS - Orthopedics, Fellowship in Arthroscopy',
      'MBBS, MS - Orthopedics, Fellowship in Limb Lengthening',
      'MBBS, MS - Orthopedics, Fellowship in Bone Tumor Surgery'
    ],
    'Dermatology': [
      'MBBS, MD - Dermatology',
      'MBBS, MD - Dermatology, DM - Dermatology',
      'MBBS, MD - Dermatology, Fellowship in Cosmetic Dermatology',
      'MBBS, MD - Dermatology, Fellowship in Pediatric Dermatology',
      'MBBS, MD - Dermatology, Fellowship in Dermatopathology',
      'MBBS, MD - Dermatology, Fellowship in Immunodermatology',
      'MBBS, MD - Dermatology, Fellowship in Dermatosurgery',
      'MBBS, MD - Dermatology, Fellowship in Laser Dermatology',
      'MBBS, MD - Dermatology, Fellowship in Hair Disorders',
      'MBBS, MD - Dermatology, Fellowship in Nail Disorders',
      'MBBS, MD - Dermatology, Fellowship in Vitiligo',
      'MBBS, MD - Dermatology, Fellowship in Psoriasis',
      'MBBS, MD - Dermatology, Fellowship in Contact Dermatitis',
      'MBBS, MD - Dermatology, Fellowship in Atopic Dermatitis'
    ],
    'Psychiatry': [
      'MBBS, MD - Psychiatry',
      'MBBS, MD - Psychiatry, DM - Child and Adolescent Psychiatry',
      'MBBS, MD - Psychiatry, DM - Geriatric Psychiatry',
      'MBBS, MD - Psychiatry, DM - Addiction Psychiatry',
      'MBBS, MD - Psychiatry, DM - Forensic Psychiatry',
      'MBBS, MD - Psychiatry, DM - Consultation-Liaison Psychiatry',
      'MBBS, MD - Psychiatry, DM - Community Psychiatry',
      'MBBS, MD - Psychiatry, DM - Rehabilitation Psychiatry',
      'MBBS, MD - Psychiatry, DM - Emergency Psychiatry',
      'MBBS, MD - Psychiatry, DM - Neuropsychiatry',
      'MBBS, MD - Psychiatry, DM - Psychosomatic Medicine',
      'MBBS, MD - Psychiatry, DM - Sleep Medicine',
      'MBBS, MD - Psychiatry, DM - Pain Medicine',
      'MBBS, MD - Psychiatry, DM - Sexual Medicine',
      'MBBS, MD - Psychiatry, DM - Eating Disorders'
    ],
    'Ophthalmology': [
      'MBBS, MS - Ophthalmology',
      'MBBS, MS - Ophthalmology, Fellowship in Retina',
      'MBBS, MS - Ophthalmology, Fellowship in Glaucoma',
      'MBBS, MS - Ophthalmology, Fellowship in Cornea',
      'MBBS, MS - Ophthalmology, Fellowship in Pediatric Ophthalmology',
      'MBBS, MS - Ophthalmology, Fellowship in Oculoplasty',
      'MBBS, MS - Ophthalmology, Fellowship in Neuro-Ophthalmology',
      'MBBS, MS - Ophthalmology, Fellowship in Uveitis',
      'MBBS, MS - Ophthalmology, Fellowship in Ocular Oncology',
      'MBBS, MS - Ophthalmology, Fellowship in Refractive Surgery',
      'MBBS, MS - Ophthalmology, Fellowship in Cataract Surgery',
      'MBBS, MS - Ophthalmology, Fellowship in Vitreoretinal Surgery',
      'MBBS, MS - Ophthalmology, Fellowship in Strabismus',
      'MBBS, MS - Ophthalmology, Fellowship in Ocular Pathology'
    ],
    'ENT': [
      'MBBS, MS - ENT',
      'MBBS, MS - ENT, Fellowship in Otology',
      'MBBS, MS - ENT, Fellowship in Rhinology',
      'MBBS, MS - ENT, Fellowship in Laryngology',
      'MBBS, MS - ENT, Fellowship in Head and Neck Surgery',
      'MBBS, MS - ENT, Fellowship in Pediatric ENT',
      'MBBS, MS - ENT, Fellowship in Skull Base Surgery',
      'MBBS, MS - ENT, Fellowship in Facial Plastic Surgery',
      'MBBS, MS - ENT, Fellowship in Neurotology',
      'MBBS, MS - ENT, Fellowship in Sleep Medicine',
      'MBBS, MS - ENT, Fellowship in Voice Disorders',
      'MBBS, MS - ENT, Fellowship in Balance Disorders',
      'MBBS, MS - ENT, Fellowship in Cochlear Implant',
      'MBBS, MS - ENT, Fellowship in Endoscopic Sinus Surgery'
    ],
    'General Medicine': [
      'MBBS, MD - General Medicine',
      'MBBS, MD - General Medicine, DM - Cardiology',
      'MBBS, MD - General Medicine, DM - Endocrinology',
      'MBBS, MD - General Medicine, DM - Gastroenterology',
      'MBBS, MD - General Medicine, DM - Nephrology',
      'MBBS, MD - General Medicine, DM - Neurology',
      'MBBS, MD - General Medicine, DM - Pulmonology',
      'MBBS, MD - General Medicine, DM - Rheumatology',
      'MBBS, MD - General Medicine, DM - Hematology',
      'MBBS, MD - General Medicine, DM - Oncology',
      'MBBS, MD - General Medicine, DM - Infectious Diseases',
      'MBBS, MD - General Medicine, DM - Critical Care Medicine',
      'MBBS, MD - General Medicine, DM - Emergency Medicine',
      'MBBS, MD - General Medicine, DM - Geriatric Medicine',
      'MBBS, MD - General Medicine, DM - Family Medicine'
    ],
    'Surgery': [
      'MBBS, MS - General Surgery',
      'MBBS, MS - General Surgery, MCh - Cardiothoracic Surgery',
      'MBBS, MS - General Surgery, MCh - Neurosurgery',
      'MBBS, MS - General Surgery, MCh - Plastic Surgery',
      'MBBS, MS - General Surgery, MCh - Urology',
      'MBBS, MS - General Surgery, MCh - Pediatric Surgery',
      'MBBS, MS - General Surgery, MCh - Surgical Oncology',
      'MBBS, MS - General Surgery, MCh - Vascular Surgery',
      'MBBS, MS - General Surgery, MCh - Gastrointestinal Surgery',
      'MBBS, MS - General Surgery, MCh - Hepatobiliary Surgery',
      'MBBS, MS - General Surgery, MCh - Endocrine Surgery',
      'MBBS, MS - General Surgery, MCh - Breast Surgery',
      'MBBS, MS - General Surgery, MCh - Colorectal Surgery',
      'MBBS, MS - General Surgery, MCh - Transplant Surgery',
      'MBBS, MS - General Surgery, MCh - Trauma Surgery'
    ],
    'Gynecology': [
      'MBBS, MS - Obstetrics and Gynecology',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Reproductive Medicine',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Oncology',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Urogynecology',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Maternal-Fetal Medicine',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Pediatric Gynecology',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Endocrinology',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Surgery',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Family Planning',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Pathology',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Radiology',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Ultrasound',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Laparoscopy',
      'MBBS, MS - Obstetrics and Gynecology, Fellowship in Gynecologic Hysteroscopy'
    ],
    'Emergency Medicine': [
      'MBBS, MD - Emergency Medicine',
      'MBBS, MD - Emergency Medicine, Fellowship in Critical Care',
      'MBBS, MD - Emergency Medicine, Fellowship in Trauma',
      'MBBS, MD - Emergency Medicine, Fellowship in Toxicology',
      'MBBS, MD - Emergency Medicine, Fellowship in Disaster Medicine',
      'MBBS, MD - Emergency Medicine, Fellowship in Pediatric Emergency Medicine',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Ultrasound',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Cardiology',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Neurology',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Psychiatry',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Radiology',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Surgery',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Anesthesiology',
      'MBBS, MD - Emergency Medicine, Fellowship in Emergency Obstetrics'
    ]
  };
  joiningYears = Array.from({length: 20}, (_, i) => new Date().getFullYear() - i);
  joiningMonths = [
    {value: 1, name: 'January'}, {value: 2, name: 'February'}, {value: 3, name: 'March'},
    {value: 4, name: 'April'}, {value: 5, name: 'May'}, {value: 6, name: 'June'},
    {value: 7, name: 'July'}, {value: 8, name: 'August'}, {value: 9, name: 'September'},
    {value: 10, name: 'October'}, {value: 11, name: 'November'}, {value: 12, name: 'December'}
  ];

  // Toast notification
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';

  // Additional properties for the original UI
  currentDate = new Date().toLocaleDateString();
  selectedDepartment = '';
  itemsPerPage = 10;
  Math = Math; // Make Math available in template

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadDoctors();
  }

  loadDoctors(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.adminService.getAllDoctors()
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (doctors) => {
          console.log('Doctors loaded from database:', doctors);
          this.doctors = doctors.map((d: any) => this.normalizeDoctor(d));
          console.log('Normalized doctors:', this.doctors);
          this.applyFilters();

          // Load profile images for each doctor
          this.doctors.forEach(doctor => {
            this.loadDoctorProfileImage(doctor.id);
          });
        },
        error: (error) => {
          console.error('Error loading doctors:', error);
          this.errorMessage = 'Failed to load doctors from database. Please check your connection and try again.';
          this.doctors = [];
          this.applyFilters();
        }
      });
  }

  normalizeDoctor(doctor: any): Doctor {
    console.log('Normalizing doctor data:', doctor);
    return {
      id: doctor.id,
      doctorId: doctor.doctorId || doctor.doctor_id,
      user_id: doctor.userId, // Map userId from backend to user_id
      name: doctor.name || doctor.full_name || 'Unknown',
      full_name: doctor.full_name,
      email: doctor.email,
      phone: doctor.phone || doctor.contact_number,
      contact_number: doctor.contact_number,
      department: doctor.department || 'Not specified',
      qualification: doctor.qualification,
      experience: doctor.experience || 0,
      gender: doctor.gender,
      joiningMonth: doctor.joiningMonth,
      joiningYear: doctor.joiningYear,
      languages: doctor.languages,
      licenceKey: doctor.licenceKey || doctor.licence_key,
      licence_key: doctor.licence_key,
      schedule: doctor.schedule,
      status: doctor.status || 'active',
      avatar: doctor.avatar,
      profileImage: doctor.profileImage,
      createdBy: doctor.createdBy,
      created_at: doctor.created_at,
      createdAt: doctor.createdAt || doctor.created_at,
      updatedAt: doctor.updatedAt,
      availableSlots: doctor.availableSlots
    };
  }

  // Load profile image for a doctor
  loadDoctorProfileImage(doctorId: string): void {
    this.adminService.getDoctorProfileImage(doctorId).subscribe({
      next: (response) => {
        console.log('🖼️ Profile image response:', response);

        // Update the doctor's avatar with the profile image from database
        const doctor = this.doctors.find(d => d.id === doctorId);
        if (doctor) {
          // Handle different image formats
          if (response.profile_image) {
            if (response.image_type === 'blob') {
              // Convert base64 to data URL for BLOB images
              doctor.avatar = `data:image/jpeg;base64,${response.profile_image}`;
            } else {
              // Use TEXT field directly (should already be a data URL)
              doctor.avatar = response.profile_image;
            }
            console.log('✅ Profile image loaded for doctor:', doctorId);
          } else {
            console.log('❌ No profile image in response for doctor:', doctorId);
          }
        }
      },
      error: (error) => {
        console.log('No profile image found for doctor:', doctorId, error);
        // Keep the default placeholder if no image is found
      }
    });
  }

  applyFilters(): void {
    let filtered = [...this.doctors];

    // Search filter
    if (this.searchTerm) {
      const search = this.searchTerm.toLowerCase();
      filtered = filtered.filter(doctor =>
        doctor.name.toLowerCase().includes(search) ||
        doctor.email.toLowerCase().includes(search) ||
        doctor.department.toLowerCase().includes(search) ||
        doctor.qualification?.toLowerCase().includes(search) ||
        (doctor.doctorId && doctor.doctorId.toLowerCase().includes(search)) ||
        (doctor.id && doctor.id.toLowerCase().includes(search))
      );
    }

    // Status filter
    if (this.selectedStatus !== 'all') {
      filtered = filtered.filter(doctor => doctor.status === this.selectedStatus);
    }

    this.filteredDoctors = filtered;
  }

  onSearchChange(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  onStatusChange(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  get paginatedDoctors(): Doctor[] {
    const startIndex = (this.currentPage - 1) * this.doctorsPerPage;
    const endIndex = startIndex + this.doctorsPerPage;
    return this.filteredDoctors.slice(startIndex, endIndex);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredDoctors.length / this.doctorsPerPage);
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  changePage(page: number): void {
    this.currentPage = page;
  }

  // Modal methods
  openCreateModal(): void {
    this.showCreateModal = true;
    this.resetNewDoctorForm();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.resetNewDoctorForm();
  }

  openEditModal(doctor: Doctor): void {
    this.selectedDoctor = doctor;
    this.editDoctor = {
      name: doctor.name,
      email: doctor.email,
      full_name: doctor.name,
      qualification: doctor.qualification || '',
      experience: doctor.experience || 0,
      contact_number: doctor.phone || '',
      department: doctor.department,
      gender: doctor.gender || '',
      joiningMonth: doctor.joiningMonth || 1,
      joiningYear: doctor.joiningYear || new Date().getFullYear(),
      languages: doctor.languages || '',
      licence_key: doctor.licenceKey || '',
      schedule: doctor.schedule || '',
      status: doctor.status
    };
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.selectedDoctor = null;
  }

  openDeleteModal(doctor: Doctor): void {
    this.doctorToDelete = doctor;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.doctorToDelete = null;
  }

  resetPassword(doctor: Doctor): void {
    this.adminService.confirmAndResetPassword(doctor.user_id || doctor.id, doctor.name || doctor.full_name || doctor.email);
  }

  viewDoctor(doctor: Doctor): void {
    this.viewingDoctor = doctor;
    this.showViewModal = true;
  }

  // Form methods
    showAddForm(): void {
    console.log('showAddForm called');
    this.showForm = true;
    this.isEditing = false;
    this.resetForm();
    this.generateAndAssignLicenceKey();
    this.autoGeneratePassword();

    // Trigger form validation and experience calculation after a short delay to ensure form is rendered
    setTimeout(() => {
      this.updateFormValidity();
      this.updateExperience();
    }, 100);

    console.log('Form should be visible:', this.showForm);
  }

    showEditForm(doctor: Doctor): void {
    console.log('🔍 Original doctor data:', doctor);

    this.showForm = true;
    this.isEditing = true;

    // Set selected doctor for update operations
    this.selectedDoctor = doctor;

    // Map doctor data to currentDoctor with correct field names
    this.currentDoctor = {
      full_name: doctor.name, // Map name to full_name
      email: doctor.email,
      contact_number: doctor.phone, // Map phone to contact_number
      department: doctor.department,
      gender: doctor.gender || '',
      qualification: doctor.qualification || '',
      experience: doctor.experience || 0,
      joiningMonth: doctor.joiningMonth || 1,
      joiningYear: doctor.joiningYear || new Date().getFullYear(),
      languages: doctor.languages || '',
      licence_key: doctor.licenceKey || '', // Map licenceKey to licence_key
      schedule: doctor.schedule || '',
      status: doctor.status || 'active',
      avatar: doctor.avatar,
      profileImage: doctor.avatar // Use avatar as profileImage for now
    };

    // Initialize language array if languages exist
    if (doctor.languages) {
      this.currentDoctor.language = doctor.languages.split(',').map(l => l.trim());
    }

    console.log('📝 Edit form data loaded:', {
      full_name: this.currentDoctor.full_name,
      contact_number: this.currentDoctor.contact_number,
      licence_key: this.currentDoctor.licence_key,
      department: this.currentDoctor.department,
      email: this.currentDoctor.email,
      phone: doctor.phone,
      licenceKey: doctor.licenceKey
    });

    // Trigger validation and experience calculation after data is loaded
    setTimeout(() => {
      this.validateName();
      this.checkEmailExists();
      this.checkPhoneExists();
      this.validateDepartment();
      this.updateFormValidity();
      this.updateExperience();
    }, 100);
  }

  resetForm(): void {
    this.currentDoctor = {
      full_name: '',
      email: '',
      password: '',
      contact_number: '',
      department: '',
      gender: '',
      qualification: '',
      experience: 0,
      joiningMonth: new Date().getMonth() + 1, // Current month
      joiningYear: new Date().getFullYear(), // Current year
      languages: '',
      licence_key: '',
      schedule: '',
      availableSlots: '',
      language: []
    };
    this.confirmPassword = '';
    this.avatarFileName = '';
    this.nameError = '';
    this.emailError = '';
    this.phoneError = '';
    this.passwordError = '';
    this.confirmPasswordError = '';
    this.departmentError = '';
    this.isFormValid = false;
    this.isEditing = false;
    this.errorMessage = '';
  }

  resetNewDoctorForm(): void {
    this.newDoctor = {
      name: '',
      email: '',
      password: '',
      full_name: '',
      qualification: '',
      experience: 0,
      contact_number: '',
      department: '',
      gender: '',
      joiningMonth: 1,
      joiningYear: new Date().getFullYear(),
      languages: '',
      licence_key: '',
      schedule: ''
    };
  }

  submitForm(): void {
    console.log('submitForm called, isEditing:', this.isEditing);
    if (this.isEditing) {
      // Show update confirmation modal
      this.showUpdateConfirmModal = true;
    } else {
      this.createDoctor();
    }
  }

  // CRUD operations
  createDoctor(): void {
    if (!this.isFormValid) {
      this.errorMessage = 'Please fill all required fields correctly';
      return;
    }

    // Prepare doctor data
    const doctorData = {
      name: this.currentDoctor.full_name,
      email: this.currentDoctor.email,
      password: this.currentDoctor.password,
      full_name: this.currentDoctor.full_name,
      qualification: this.currentDoctor.qualification,
      experience: this.currentDoctor.experience,
      contact_number: this.currentDoctor.contact_number,
      department: this.currentDoctor.department,
      gender: this.currentDoctor.gender,
      joiningMonth: this.currentDoctor.joiningMonth,
      joiningYear: this.currentDoctor.joiningYear,
      languages: this.currentDoctor.languages,
      licence_key: this.currentDoctor.licence_key,
      schedule: this.currentDoctor.schedule,
      avatar: this.currentDoctor.avatar,
      profileImage: this.currentDoctor.profileImage
    };

    console.log('📤 Sending doctor data to backend:', {
      name: doctorData.name,
      email: doctorData.email,
      department: doctorData.department,
      gender: doctorData.gender,
      languages: doctorData.languages,
      licence_key: doctorData.licence_key,
      schedule: doctorData.schedule,
      joiningMonth: doctorData.joiningMonth,
      joiningYear: doctorData.joiningYear,
      hasAvatar: !!doctorData.avatar,
      hasProfileImage: !!doctorData.profileImage,
      avatarLength: doctorData.avatar ? doctorData.avatar.length : 0,
      profileImageLength: doctorData.profileImage ? doctorData.profileImage.length : 0
    });

    // Debug: Log the currentDoctor object to see what's actually in the form
    console.log('🔍 Debug - currentDoctor object:', {
      full_name: this.currentDoctor.full_name,
      email: this.currentDoctor.email,
      department: this.currentDoctor.department,
      gender: this.currentDoctor.gender,
      joiningMonth: this.currentDoctor.joiningMonth,
      joiningYear: this.currentDoctor.joiningYear,
      languages: this.currentDoctor.languages,
      language: this.currentDoctor.language,
      licence_key: this.currentDoctor.licence_key,
      schedule: this.currentDoctor.schedule
    });

    this.isLoading = true;
    this.adminService.createDoctor(doctorData)
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response) => {
          console.log('Doctor created successfully:', response);

          // Show success toast with doctor details
          const doctorName = doctorData.full_name;
          const doctorId = response.doctor?.doctorId || response.doctor?.id || 'N/A';
          this.showSuccessToast(`Doctor ${doctorName} (ID: ${doctorId}) created successfully!`);

          // Show credentials modal
          this.newDoctorCredentials = {
            full_name: doctorData.full_name,
            email: doctorData.email,
            password: doctorData.password
          };
          this.showCredentialsModal = true;
          this.showForm = false;
          this.loadDoctors();
        },
        error: (error) => {
          console.error('Error creating doctor:', error);
          this.errorMessage = error.error?.message || 'Failed to create doctor';

          // Show error toast with doctor details
          const doctorName = doctorData.full_name;
          this.showErrorToast(`Failed to create doctor ${doctorName}. Please try again.`);
        }
      });
  }

  updateDoctor(): void {
    if (!this.isFormValid) {
      this.errorMessage = 'Please fill all required fields correctly';
      return;
    }

    // Prepare update data
    const updateData = {
      name: this.currentDoctor.full_name,
      email: this.currentDoctor.email,
      full_name: this.currentDoctor.full_name,
      qualification: this.currentDoctor.qualification,
      experience: this.currentDoctor.experience,
      contact_number: this.currentDoctor.contact_number,
      department: this.currentDoctor.department,
      gender: this.currentDoctor.gender,
      joiningMonth: this.currentDoctor.joiningMonth,
      joiningYear: this.currentDoctor.joiningYear,
      languages: this.currentDoctor.languages,
      licence_key: this.currentDoctor.licence_key,
      schedule: this.currentDoctor.schedule,
      status: this.currentDoctor.status || 'active',
      avatar: this.currentDoctor.avatar,
      profileImage: this.currentDoctor.profileImage
    };

    this.isLoading = true;
    this.adminService.updateDoctor(this.selectedDoctor!.id, updateData)
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response) => {
          console.log('Doctor updated successfully:', response);
          this.showForm = false;
          this.loadDoctors();
          // Show success toast with doctor details
          const doctorName = this.currentDoctor.full_name;
          const doctorId = this.selectedDoctor?.doctorId || this.selectedDoctor?.id || 'N/A';
          this.showSuccessToast(`Doctor ${doctorName} (ID: ${doctorId}) updated successfully!`);
        },
        error: (error) => {
          console.error('Error updating doctor:', error);
          this.errorMessage = error.error?.message || 'Failed to update doctor';

          // Show error toast with doctor details
          const doctorName = this.currentDoctor.full_name;
          const doctorId = this.selectedDoctor?.doctorId || this.selectedDoctor?.id || 'N/A';
          this.showErrorToast(`Failed to update doctor ${doctorName} (ID: ${doctorId}). Please try again.`);
        }
      });
  }

  deleteDoctor(): void {
    if (!this.doctorToDelete) {
      console.error('No doctor selected for deletion');
      return;
    }

    console.log('Deleting doctor:', this.doctorToDelete);
    console.log('Available IDs:', {
      id: this.doctorToDelete.id,
      doctorId: this.doctorToDelete.doctorId,
      user_id: this.doctorToDelete.user_id
    });

    this.isLoading = true;
    // Use user_id instead of doctor table id for deletion
    const doctorUserId = this.doctorToDelete.user_id || this.doctorToDelete.id;
    console.log('Using doctorUserId for deletion:', doctorUserId);
    
    this.adminService.deleteDoctor(doctorUserId)
      .pipe(
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response) => {
          console.log('Doctor deleted successfully:', response);
          this.closeDeleteModal();
          this.loadDoctors();

          // Show success toast with doctor details
          const doctorName = this.doctorToDelete?.name || this.doctorToDelete?.full_name || 'Unknown';
          const doctorId = this.doctorToDelete?.doctorId || this.doctorToDelete?.id || 'N/A';
          console.log('Success toast - Doctor name:', doctorName, 'ID:', doctorId);
          this.showSuccessToast(`Doctor ${doctorName} (ID: ${doctorId}) deleted successfully!`);
        },
        error: (error) => {
          console.error('Error deleting doctor:', error);
          this.errorMessage = error.error?.message || 'Failed to delete doctor';

          // Show error toast with doctor details
          const doctorName = this.doctorToDelete?.name || this.doctorToDelete?.full_name || 'Unknown';
          const doctorId = this.doctorToDelete?.doctorId || this.doctorToDelete?.id || 'N/A';
          console.log('Error toast - Doctor name:', doctorName, 'ID:', doctorId);
          this.showErrorToast(`Failed to delete doctor ${doctorName} (ID: ${doctorId}). Please try again.`);
        }
      });
  }

  // Advanced form validation methods
  validateName(): void {
    if (!this.currentDoctor.full_name || this.currentDoctor.full_name.trim().length < 2) {
      this.nameError = 'Name must be at least 2 characters long';
    } else if (this.currentDoctor.full_name.trim().length > 50) {
      this.nameError = 'Name must be less than 50 characters';
    } else {
      this.nameError = '';
    }
    this.updateFormValidity();
  }

  checkEmailExists(): void {
    if (!this.currentDoctor.email) {
      this.emailError = 'Email is required';
    } else if (!this.isValidEmail(this.currentDoctor.email)) {
      this.emailError = 'Please enter a valid email address';
    } else {
      // Check if email already exists (only for new doctors)
      if (!this.isEditing) {
        const existingDoctor = this.doctors.find(d => d.email === this.currentDoctor.email);
        if (existingDoctor) {
          this.emailError = 'Email already exists';
        } else {
          this.emailError = '';
        }
      } else {
        this.emailError = '';
      }
    }
    this.updateFormValidity();
  }

  checkPhoneExists(): void {
    if (!this.currentDoctor.contact_number) {
      this.phoneError = 'Phone number is required';
    } else if (!this.isValidPhoneNumber(this.currentDoctor.contact_number)) {
      this.phoneError = 'Please enter a valid 10-digit phone number';
    } else {
      // Check if phone already exists (only for new doctors)
      if (!this.isEditing) {
        const existingDoctor = this.doctors.find(d => d.phone === this.currentDoctor.contact_number);
        if (existingDoctor) {
          this.phoneError = 'Phone number already exists';
        } else {
          this.phoneError = '';
        }
      } else {
        this.phoneError = '';
      }
    }
    this.updateFormValidity();
  }

  validatePhoneNumber(): void {
    if (!this.currentDoctor.contact_number) {
      this.phoneError = 'Phone number is required';
    } else if (!this.isValidPhoneNumber(this.currentDoctor.contact_number)) {
      this.phoneError = 'Please enter a valid 10-digit phone number';
    } else {
      this.phoneError = '';
    }
    this.updateFormValidity();
  }

  validatePassword(): void {
    // Skip password validation during editing
    if (this.isEditing) {
      this.passwordError = '';
      return;
    }

    if (!this.currentDoctor.password) {
      this.passwordError = 'Password is required';
    } else if (this.currentDoctor.password.length < 6) {
      this.passwordError = 'Password must be at least 6 characters long';
    } else if (!this.isStrongPassword(this.currentDoctor.password)) {
      this.passwordError = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
    } else {
      this.passwordError = '';
    }
    this.updateFormValidity();
  }

  validateConfirmPassword(): void {
    if (!this.confirmPassword) {
      this.confirmPasswordError = 'Please confirm your password';
    } else if (this.confirmPassword !== this.currentDoctor.password) {
      this.confirmPasswordError = 'Passwords do not match';
    } else {
      this.confirmPasswordError = '';
    }
    this.updateFormValidity();
  }

  validateDepartment(): void {
    if (!this.currentDoctor.department) {
      this.departmentError = 'Department is required';
    } else {
      this.departmentError = '';
    }
    this.updateFormValidity();
  }

  updateQualifications(): void {
    if (this.currentDoctor.department && this.qualificationMappings[this.currentDoctor.department]) {
      this.departmentQualifications = this.qualificationMappings[this.currentDoctor.department];
    } else {
      this.departmentQualifications = [];
    }
    // Reset qualification when department changes
    this.currentDoctor.qualification = '';
  }

  // Utility validation methods
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isValidPhoneNumber(phone: string): boolean {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(phone);
  }

  isStrongPassword(password: string): boolean {
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    return hasUpperCase && hasLowerCase && hasNumbers;
  }

  // Password generation
  autoGeneratePassword(): void {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';

    // Ensure at least one of each required character type
    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]; // Uppercase
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]; // Lowercase
    password += '0123456789'[Math.floor(Math.random() * 10)]; // Number
    password += '!@#$%^&*'[Math.floor(Math.random() * 8)]; // Special character

    // Fill the rest randomly
    for (let i = 4; i < 12; i++) {
      password += chars[Math.floor(Math.random() * chars.length)];
    }

    // Shuffle the password
    password = password.split('').sort(() => Math.random() - 0.5).join('');

    this.currentDoctor.password = password;
    this.validatePassword();

    // Auto-fill confirm password if it's empty
    if (!this.confirmPassword) {
      this.confirmPassword = password;
      this.validateConfirmPassword();
    }
  }

  // Licence key generation
  generateAndAssignLicenceKey(): void {
    const prefix = 'LIC';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    const licenceKey = `${prefix}${timestamp}${random}`;

    this.currentDoctor.licence_key = licenceKey;
  }

  // Image upload handling with compression
  onAvatarChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.errorMessage = 'Please select a valid image file';
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage = 'Image size must be less than 5MB';
        return;
      }

      this.avatarFileName = file.name;

      // Compress and create preview
      this.compressImage(file, (compressedDataUrl: string) => {
        this.currentDoctor.avatar = compressedDataUrl;
        this.currentDoctor.profileImage = compressedDataUrl; // Also store in profileImage for BLOB storage

        console.log('📸 Image uploaded and compressed:', {
          fileName: file.name,
          originalSize: file.size,
          compressedLength: compressedDataUrl.length,
          hasAvatar: !!this.currentDoctor.avatar,
          hasProfileImage: !!this.currentDoctor.profileImage
        });
      });
    }
  }

  // Image compression function
  private compressImage(file: File, callback: (dataUrl: string) => void): void {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      // Calculate new dimensions (max 300x300 for avatar)
      const maxSize = 300;
      let { width, height } = img;

      if (width > height) {
        if (width > maxSize) {
          height = (height * maxSize) / width;
          width = maxSize;
        }
      } else {
        if (height > maxSize) {
          width = (width * maxSize) / height;
          height = maxSize;
        }
      }

      // Set canvas dimensions
      canvas.width = width;
      canvas.height = height;

      // Draw and compress image
      ctx?.drawImage(img, 0, 0, width, height);

      // Convert to data URL with compression (0.7 quality)
      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);

      console.log('Image compressed:', {
        originalSize: file.size,
        compressedSize: Math.round(compressedDataUrl.length * 0.75), // Approximate size
        dimensions: `${width}x${height}`
      });

      callback(compressedDataUrl);
    };

    img.onerror = () => {
      console.error('Error loading image for compression');
      // Fallback to original file
      const reader = new FileReader();
      reader.onload = (e: any) => {
        callback(e.target.result);
      };
      reader.readAsDataURL(file);
    };

    img.src = URL.createObjectURL(file);
  }

  // Language management
  addLanguage(event: any): void {
    const selectedLanguage = event.target.value;
    if (selectedLanguage && !this.currentDoctor.language?.includes(selectedLanguage)) {
      if (!this.currentDoctor.language) {
        this.currentDoctor.language = [];
      }
      this.currentDoctor.language.push(selectedLanguage);
      event.target.value = '';
    }
  }

  removeLanguage(lang: string): void {
    if (this.currentDoctor.language) {
      this.currentDoctor.language = this.currentDoctor.language.filter((l: string) => l !== lang);
    }
  }

  // Experience calculation
  updateExperience(): void {
    if (this.currentDoctor.joiningYear && this.currentDoctor.joiningMonth) {
      const currentDate = new Date();
      const joiningDate = new Date(this.currentDoctor.joiningYear, this.currentDoctor.joiningMonth - 1);

      // Calculate the difference in years
      let experienceInYears = currentDate.getFullYear() - joiningDate.getFullYear();
      const monthDiff = currentDate.getMonth() - joiningDate.getMonth();

      // Adjust for months - if current month is before joining month, subtract 1 year
      if (monthDiff < 0 || (monthDiff === 0 && currentDate.getDate() < joiningDate.getDate())) {
        experienceInYears--;
      }

      // Ensure experience is not negative
      this.currentDoctor.experience = Math.max(0, experienceInYears);

      console.log('Experience calculated:', {
        joiningDate: joiningDate.toDateString(),
        currentDate: currentDate.toDateString(),
        experienceInYears: this.currentDoctor.experience
      });
    } else {
      // Reset experience if joining date is not set
      this.currentDoctor.experience = 0;
    }
  }

  // Form validation
  updateFormValidity(): void {
    const hasValidName = !this.nameError && this.currentDoctor.full_name;
    const hasValidEmail = !this.emailError && this.currentDoctor.email;
    const hasValidPhone = !this.phoneError && this.currentDoctor.contact_number;
    const hasValidPassword = !this.passwordError && this.currentDoctor.password;
    const hasValidConfirmPassword = !this.confirmPasswordError && this.confirmPassword;
    const hasValidDepartment = !this.departmentError && this.currentDoctor.department;

    if (this.isEditing) {
      // For editing, password is optional
      this.isFormValid = hasValidName && hasValidEmail && hasValidPhone && hasValidDepartment;
    } else {
      // For creating, all fields are required
      this.isFormValid = hasValidName && hasValidEmail && hasValidPhone && hasValidPassword && hasValidConfirmPassword && hasValidDepartment;
    }

    console.log('Form validation:', {
      hasValidName,
      hasValidEmail,
      hasValidPhone,
      hasValidPassword,
      hasValidConfirmPassword,
      hasValidDepartment,
      isFormValid: this.isFormValid,
      isEditing: this.isEditing
    });
  }

  // Additional modal methods
  initiateDelete(doctor: Doctor): void {
    console.log('Initiating delete for doctor:', doctor);
    console.log('Doctor name:', doctor.name, 'full_name:', doctor.full_name);
    console.log('Doctor ID:', doctor.id, 'doctorId:', doctor.doctorId);

    // Ensure we have the correct data structure
    const doctorToDelete = {
      ...doctor,
      name: doctor.name || doctor.full_name || 'Unknown',
      doctorId: doctor.doctorId || doctor.id || 'N/A'
    };

    console.log('Normalized doctor for deletion:', doctorToDelete);
    this.doctorToDelete = doctorToDelete;
    this.showDeleteModal = true;
  }

  confirmDelete(): void {
    if (this.doctorToDelete) {
      this.deleteDoctor();
    }
  }

  closeCredentialsModal(): void {
    this.showCredentialsModal = false;
    this.newDoctorCredentials = null;
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.showSuccessToast('Copied to clipboard!');
    });
  }

  showSuccessToast(message: string): void {
    this.showToast = true;
    this.toastMessage = message;
    this.toastType = 'success';
    setTimeout(() => this.showToast = false, 3000);
  }

  showErrorToast(message: string): void {
    this.showToast = true;
    this.toastMessage = message;
    this.toastType = 'error';
    setTimeout(() => this.showToast = false, 3000);
  }

  cancelUpdate(): void {
    this.showUpdateConfirmModal = false;
  }

  confirmUpdate(): void {
    this.showUpdateConfirmModal = false;
    this.updateDoctor();
  }

  cancelCancel(): void {
    this.showCancelConfirmModal = false;
  }

  confirmCancel(): void {
    this.showCancelConfirmModal = false;
    this.resetForm();
    this.showForm = false;
  }

  cancelForm(): void {
    if (this.isEditing) {
      // Show cancel confirmation modal in edit mode
      this.showCancelConfirmModal = true;
    } else {
      // In add mode, just close the form
      this.showForm = false;
      this.resetForm();
    }
  }

  filterDoctors(): void {
    this.applyFilters();
  }

  // Utility methods
  getStatusClass(status: string | undefined): string {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusText(status: string | undefined): string {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  getEndIndex(): number {
    return Math.min(this.currentPage * this.doctorsPerPage, this.filteredDoctors.length);
  }

  getPages(): number[] {
    const pages = [];
    const start = Math.max(1, this.currentPage - 2);
    const end = Math.min(this.totalPages, this.currentPage + 2);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  // Debug method to check form data
  debugFormData(): void {
    console.log('🔍 Debug - Form Data:', {
      full_name: this.currentDoctor.full_name,
      email: this.currentDoctor.email,
      department: this.currentDoctor.department,
      gender: this.currentDoctor.gender,
      joiningMonth: this.currentDoctor.joiningMonth,
      joiningYear: this.currentDoctor.joiningYear,
      languages: this.currentDoctor.languages,
      licence_key: this.currentDoctor.licence_key,
      schedule: this.currentDoctor.schedule,
      qualification: this.currentDoctor.qualification,
      experience: this.currentDoctor.experience,
      contact_number: this.currentDoctor.contact_number
    });

    alert('Check browser console for form data debug information');
  }
}
