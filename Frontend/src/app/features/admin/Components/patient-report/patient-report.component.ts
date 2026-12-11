// patient-report.component.ts
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { AdminService } from '../../../../core/services/admin.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';

interface Patient {
  id: string;
  name: string;
  dob?: string; // Date of birth in ISO format (YYYY-MM-DD)
  age?: number; // Optional, for backward compatibility
  gender: string;
  phone: string;
  email: string;
  lastVisit: Date;
  diagnosis: string;
  status: 'active' | 'inactive';
}

@Component({
  selector: 'app-patient-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './patient-report.component.html',
  styleUrls: ['./patient-report.component.css']
})
export class PatientReportComponent implements OnInit {
  patients: Patient[] = [];
  filteredPatients: Patient[] = [];
  filters = {
    patientId: '',
    status: '',
    searchTerm: '',
    startDate: '',
    endDate: ''
  };

  // Modal properties
  isModalOpen = false;
  selectedPatient: Patient | null = null;
  
  // Loading state
  isLoading = false;
  error: string | null = null;

  constructor(private adminService: AdminService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.loadPatients();
  }

  // Calculate age from dob (YYYY-MM-DD) or fallback to age property
  calculateAge(dob?: string, fallbackAge?: number): number | string {
    if (dob) {
      const birthDate = new Date(dob);
      if (isNaN(birthDate.getTime())) return fallbackAge ?? 'N/A';
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    }
    return fallbackAge ?? 'N/A';
  }

  loadPatients() {
    this.isLoading = true;
    this.error = null;
    
    this.adminService.getAllPatients().pipe(
      catchError(error => {
        console.error('Error loading patients:', error);
        this.error = 'Failed to load patients. Please try again.';
        this.isLoading = false;
        return of([]);
      })
    ).subscribe({
      next: (patients) => {
        this.patients = patients.map((patient: any) => ({
          id: patient.id || patient.patientId || `P${Date.now()}`,
          name: patient.name || patient.fullName || patient.full_name || 'Unknown',
          // Prefer dob, then dateOfBirth, fallback to undefined
          dob: patient.dob || patient.dateOfBirth || undefined,
          age: patient.age, // May be undefined
          gender: patient.gender || 'Not specified',
          phone: patient.phone || patient.contact || patient.contact_number || 'Not provided',
          email: patient.email || 'Not provided',
          lastVisit: patient.lastVisit ? new Date(patient.lastVisit) :
                    patient.admissionDate ? new Date(patient.admissionDate) :
                    patient.registrationDate ? new Date(patient.registrationDate) :
                    new Date(),
          diagnosis: patient.diagnosis || patient.reason || patient.medicalHistory || 'Not specified',
          status: patient.status || 'active'
        }));
        
        this.filteredPatients = [...this.patients];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error in subscribe:', error);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        this.cdr.detectChanges();
      }
    });
  }

  refreshData() {
    this.loadPatients();
  }

  applyFilters() {
    this.filteredPatients = this.patients.filter(patient => {
      const matchesId = !this.filters.patientId ||
        patient.id.toLowerCase().includes(this.filters.patientId.toLowerCase());

      const matchesStatus = !this.filters.status || patient.status === this.filters.status;

      const matchesSearch = !this.filters.searchTerm ||
        patient.name.toLowerCase().includes(this.filters.searchTerm.toLowerCase()) ||
        patient.email.toLowerCase().includes(this.filters.searchTerm.toLowerCase()) ||
        patient.diagnosis.toLowerCase().includes(this.filters.searchTerm.toLowerCase());

      const matchesStartDate = !this.filters.startDate ||
        patient.lastVisit >= new Date(this.filters.startDate);

      const matchesEndDate = !this.filters.endDate ||
        patient.lastVisit <= new Date(this.filters.endDate);

      return matchesId && matchesStatus && matchesSearch && matchesStartDate && matchesEndDate;
    });
  }

  clearFilters() {
    this.filters = {
      patientId: '',
      status: '',
      searchTerm: '',
      startDate: '',
      endDate: ''
    };
    this.filteredPatients = [...this.patients];
  }

  exportReport(format: string) {
    if (this.filteredPatients.length === 0) {
      alert('No data available to export. Please check your filters.');
      return;
    }

    try {
      switch (format.toLowerCase()) {
        case 'pdf':
          this.exportToPDF();
          break;
        case 'excel':
          this.exportToExcel();
          break;
        case 'csv':
          this.exportToCSV();
          break;
        default:
          console.error('Unsupported export format:', format);
          alert('Unsupported export format. Please try PDF, Excel, or CSV.');
      }
    } catch (error) {
      console.error('Export error:', error);
      alert('Export failed. Please try again.');
    }
  }

  private exportToPDF() {
    try {
      const doc = new jsPDF();
      const title = 'Patient Report';
      const currentDate = new Date().toLocaleDateString();

      // Add title and date
      doc.setFontSize(18);
      doc.text(title, 14, 15);
      doc.setFontSize(10);
      doc.text(`Generated on: ${currentDate}`, 14, 22);

      // Prepare table data
      const tableData = this.filteredPatients.map(patient => [
        patient.id,
        patient.name,
        `${this.calculateAge(patient.dob, patient.age)} / ${patient.gender}`,
        patient.phone,
        patient.email,
        patient.lastVisit.toLocaleDateString(),
        patient.diagnosis,
        patient.status.toUpperCase()
      ]);

      // Add table
      (doc as any).autoTable({
        head: [['ID', 'Name', 'Age/Gender', 'Phone', 'Email', 'Last Visit', 'Diagnosis', 'Status']],
        body: tableData,
        startY: 30,
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [59, 130, 119] } // teal color
      });

      doc.save('patient-report.pdf');
    } catch (error) {
      console.error('PDF export error:', error);
      alert('PDF export failed. Please try again.');
    }
  }

  private exportToExcel() {
    try {
      // Create CSV content (Excel can open CSV files)
      const csvContent = this.generateCSVContent();
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = 'patient-report.csv';
      link.style.display = 'none';
      
      // Append to body, click, and cleanup
      document.body.appendChild(link);
      link.click();
      
      // Cleanup after a short delay
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 100);
    } catch (error) {
      console.error('Excel export error:', error);
      alert('Excel export failed. Please try again.');
    }
  }

  private exportToCSV() {
    try {
      const csvContent = this.generateCSVContent();
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = 'patient-report.csv';
      link.style.display = 'none';
      
      // Append to body, click, and cleanup
      document.body.appendChild(link);
      link.click();
      
      // Cleanup after a short delay
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 100);
    } catch (error) {
      console.error('CSV export error:', error);
      alert('CSV export failed. Please try again.');
    }
  }

  private generateCSVContent(): string {
    const headers = ['ID', 'Name', 'Age/Gender', 'Phone', 'Email', 'Last Visit', 'Diagnosis', 'Status'];
    const csvRows = [headers.join(',')];
    
    this.filteredPatients.forEach(patient => {
      const row = [
        `"${patient.id}"`,
        `"${patient.name}"`,
        `"${this.calculateAge(patient.dob, patient.age)} / ${patient.gender}"`,
        `"${patient.phone}"`,
        `"${patient.email}"`,
        `"${patient.lastVisit.toLocaleDateString()}"`,
        `"${patient.diagnosis}"`,
        `"${patient.status}"`
      ];
      csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
  }

  viewDetails(patient: Patient) {
    this.selectedPatient = patient;
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.selectedPatient = null;
  }

  onModalBackdropClick(event: Event) {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  getStatusBadgeClass(status: string): string {
    return status === 'active'
      ? 'bg-green-100 text-green-800'
      : 'bg-red-100 text-red-800';
  }
}
