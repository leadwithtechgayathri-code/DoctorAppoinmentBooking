import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, OperatorFunction, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from './auth.service';

export type DocumentType =
  'LAB_REPORT' | 'SCAN_REPORT' | 'PRESCRIPTION' | 'DISCHARGE_SUMMARY' | 'VACCINATION' | 'OTHER';

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  LAB_REPORT: 'Lab report',
  SCAN_REPORT: 'Scan / imaging report',
  PRESCRIPTION: 'Prescription',
  DISCHARGE_SUMMARY: 'Discharge summary',
  VACCINATION: 'Vaccination record',
  OTHER: 'Other'
};

export interface MedicalDocument {
  id: string;
  patientId: string;
  title: string;
  docType: DocumentType;
  recordDate: string | null;
  source: string | null;
  note: string | null;
  appointmentId: string | null;
  fileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  createdAt: string;
  uploadedByName: string;
}

export interface DocumentAccessEntry {
  id: number;
  documentId: string | null;
  documentTitle: string;
  action: 'VIEW' | 'DOWNLOAD' | 'UPLOAD' | 'DELETE';
  viewerRole: string;
  viewerName: string;
  accessedAt: string;
}

export interface UploadDocumentRequest {
  file: File;
  title: string;
  docType: DocumentType;
  recordDate?: string;
  source?: string;
  note?: string;
  appointmentId?: string;
  consent: boolean;
}

/** Patient medical documents. Patients manage their own; doctors read their patients'. */
@Injectable({ providedIn: 'root' })
export class MedicalDocumentService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost:3000/api/documents';

  static readonly MAX_BYTES = 10 * 1024 * 1024;
  static readonly ACCEPT = 'application/pdf,image/jpeg,image/png';

  private headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.getAuthToken() || ''}` });
  }

  private fail<T>(fallback: string): OperatorFunction<T, T> {
    return catchError<T, Observable<never>>((error: any) =>
      throwError(() => new Error(error?.error?.message || fallback)));
  }

  /** Patients: their own documents. Doctors: pass the patient's id. */
  list(patientId?: string): Observable<MedicalDocument[]> {
    const params = patientId ? new HttpParams().set('patientId', patientId) : undefined;
    return this.http.get<MedicalDocument[]>(this.apiUrl, { headers: this.headers(), params })
      .pipe(this.fail('Could not load documents'));
  }

  upload(req: UploadDocumentRequest): Observable<MedicalDocument> {
    const form = new FormData();
    form.append('file', req.file, req.file.name);
    form.append('title', req.title);
    form.append('docType', req.docType);
    form.append('consent', String(req.consent));
    if (req.recordDate) form.append('recordDate', req.recordDate);
    if (req.source) form.append('source', req.source);
    if (req.note) form.append('note', req.note);
    if (req.appointmentId) form.append('appointmentId', req.appointmentId);
    // No Content-Type header: the browser sets the multipart boundary itself
    return this.http.post<MedicalDocument>(this.apiUrl, form, { headers: this.headers() })
      .pipe(this.fail('Upload failed'));
  }

  /** Fetches the file with the login token (files are never served by public link). */
  getFile(id: string, download = false): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${encodeURIComponent(id)}/file${download ? '?download=1' : ''}`,
      { headers: this.headers(), responseType: 'blob' })
      .pipe(this.fail('Could not open the document'));
  }

  delete(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${encodeURIComponent(id)}`, { headers: this.headers() })
      .pipe(this.fail('Could not delete the document'));
  }

  accessLog(): Observable<DocumentAccessEntry[]> {
    return this.http.get<DocumentAccessEntry[]>(`${this.apiUrl}/access-log`, { headers: this.headers() })
      .pipe(this.fail('Could not load the access history'));
  }
}
