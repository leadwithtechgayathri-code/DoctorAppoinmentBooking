// doctor-report.component.ts
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { AdminService } from '../../../../core/services/admin.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';

interface Doctor {
  id: string;
  name: string;
  department: string;
  email: string;
  phone: string;
  specialization: string;
  experience: string;
  qualifications: string;
  status: string;
}

@Component({
  selector: 'app-doctor-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctor-report.component.html',
  styleUrls: ['./doctor-report.component.css']
})
export class DoctorReportComponent implements OnInit {
  doctors: Doctor[] = [];
  filteredDoctors: Doctor[] = [];
  filters = {
    doctorId: '',
    department: '',
    searchTerm: ''
  };

  // Modal properties
  isModalOpen = false;
  selectedDoctor: Doctor | null = null;
  
  // Loading state
  isLoading = false;
  error: string | null = null;

  constructor(private adminService: AdminService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.loadDoctors();
  }

  loadDoctors() {
    this.isLoading = true;
    this.error = null;
    
    this.adminService.getAllDoctors().pipe(
      catchError(error => {
        console.error('Error loading doctors:', error);
        this.error = 'Failed to load doctors. Please try again.';
        this.isLoading = false;
        return of([]);
      })
    ).subscribe({
      next: (doctors) => {
        this.doctors = doctors.map((doctor: any) => ({
          id: doctor.id || doctor.doctorId || `D${Date.now()}`,
          name: doctor.name || doctor.full_name || 'Unknown',
          department: doctor.department || doctor.specialization || 'General',
          email: doctor.email || 'Not provided',
          phone: doctor.phone || doctor.contact_number || 'Not provided',
          specialization: doctor.specialization || doctor.department || 'General Medicine',
          experience: doctor.experience || 'Not specified',
          qualifications: doctor.qualifications || doctor.qualification || 'Not specified',
          status: doctor.status || 'active'
        }));
        
        this.filteredDoctors = [...this.doctors];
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
    this.loadDoctors();
  }

  applyFilters() {
    this.filteredDoctors = this.doctors.filter(doctor => {
      const matchesId = !this.filters.doctorId || doctor.id === this.filters.doctorId;
      const matchesDepartment = !this.filters.department || doctor.department === this.filters.department;
      const matchesSearch = !this.filters.searchTerm ||
        doctor.name.toLowerCase().includes(this.filters.searchTerm.toLowerCase()) ||
        doctor.email.toLowerCase().includes(this.filters.searchTerm.toLowerCase()) ||
        doctor.specialization.toLowerCase().includes(this.filters.searchTerm.toLowerCase());

      return matchesId && matchesDepartment && matchesSearch;
    });
  }

  getUniqueDepartments(): string[] {
    const departments = this.doctors.map(doctor => doctor.department);
    return Array.from(new Set(departments)).sort();
  }

  exportReport(format: string) {
    if (this.filteredDoctors.length === 0) {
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
      const title = 'Doctor Report';
      const currentDate = new Date().toLocaleDateString();

      // Add title and date
      doc.setFontSize(18);
      doc.text(title, 14, 15);
      doc.setFontSize(10);
      doc.text(`Generated on: ${currentDate}`, 14, 22);

      // Prepare table data
      const tableData = this.filteredDoctors.map(doctor => [
        doctor.id,
        doctor.name,
        doctor.department,
        doctor.email,
        doctor.phone,
        doctor.specialization,
        doctor.experience,
        doctor.status.toUpperCase()
      ]);

      // Add table
      (doc as any).autoTable({
        head: [['ID', 'Name', 'Department', 'Email', 'Phone', 'Specialization', 'Experience', 'Status']],
        body: tableData,
        startY: 30,
        theme: 'grid',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [59, 130, 119] } // teal color
      });

      doc.save('doctor-report.pdf');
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
      link.download = 'doctor-report.csv';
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
      link.download = 'doctor-report.csv';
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
    const headers = ['ID', 'Name', 'Department', 'Email', 'Phone', 'Specialization', 'Experience', 'Status'];
    const csvRows = [headers.join(',')];
    
    this.filteredDoctors.forEach(doctor => {
      const row = [
        `"${doctor.id}"`,
        `"${doctor.name}"`,
        `"${doctor.department}"`,
        `"${doctor.email}"`,
        `"${doctor.phone}"`,
        `"${doctor.specialization}"`,
        `"${doctor.experience}"`,
        `"${doctor.status}"`
      ];
      csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
  }

  exportSingle(doctor: Doctor, format: string) {
    if (!doctor) {
      alert('No doctor data available to export.');
      return;
    }

    try {
      switch (format.toLowerCase()) {
        case 'pdf':
          this.exportSingleToPDF(doctor);
          break;
        case 'excel':
        case 'csv':
          this.exportSingleToCSV(doctor);
          break;
        default:
          console.error('Unsupported export format:', format);
          alert('Unsupported export format. Please try PDF, Excel, or CSV.');
      }
    } catch (error) {
      console.error('Single export error:', error);
      alert('Export failed. Please try again.');
    }
  }

  private exportSingleToPDF(doctor: Doctor) {
    try {
      const doc = new jsPDF();
      const title = `Doctor Report - ${doctor.name}`;
      const currentDate = new Date().toLocaleDateString();

      // Add title and date
      doc.setFontSize(18);
      doc.text(title, 14, 15);
      doc.setFontSize(10);
      doc.text(`Generated on: ${currentDate}`, 14, 22);

      // Add doctor details
      let yPosition = 35;
      doc.setFontSize(12);
      doc.text(`Doctor ID: ${doctor.id}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Name: ${doctor.name}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Department: ${doctor.department}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Email: ${doctor.email}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Phone: ${doctor.phone}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Specialization: ${doctor.specialization}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Experience: ${doctor.experience}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Qualifications: ${doctor.qualifications}`, 14, yPosition);
      yPosition += 7;
      doc.text(`Status: ${doctor.status.toUpperCase()}`, 14, yPosition);

      doc.save(`doctor-report-${doctor.name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
    } catch (error) {
      console.error('Single PDF export error:', error);
      alert('PDF export failed. Please try again.');
    }
  }

  private exportSingleToCSV(doctor: Doctor) {
    try {
      const headers = ['ID', 'Name', 'Department', 'Email', 'Phone', 'Specialization', 'Experience', 'Qualifications', 'Status'];
      const row = [
        `"${doctor.id}"`,
        `"${doctor.name}"`,
        `"${doctor.department}"`,
        `"${doctor.email}"`,
        `"${doctor.phone}"`,
        `"${doctor.specialization}"`,
        `"${doctor.experience}"`,
        `"${doctor.qualifications}"`,
        `"${doctor.status}"`
      ];
      
      const csvContent = [headers.join(','), row.join(',')].join('\n');
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = `doctor-${doctor.name.replace(/\s+/g, '-').toLowerCase()}.csv`;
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
      console.error('Single CSV export error:', error);
      alert('CSV export failed. Please try again.');
    }
  }

  viewDetails(doctor: Doctor) {
    this.selectedDoctor = doctor;
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.selectedDoctor = null;
  }

  onModalBackdropClick(event: Event) {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }
}
