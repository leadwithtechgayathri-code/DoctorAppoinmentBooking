import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DOCUMENT_TYPE_LABELS, DocumentAccessEntry, DocumentType, MedicalDocument, MedicalDocumentService
} from '../../core/services/medical-document.service';

/**
 * Medical documents for one patient.
 *  - mode "patient": the logged-in patient's own documents; can upload, delete
 *    and see who has opened them.
 *  - mode "doctor":  read-only list of a patient's documents (pass patientId).
 * Admins never see this component (the API refuses them too).
 */
@Component({
  selector: 'app-patient-documents',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 md:p-6" aria-labelledby="docs-heading">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div>
        <h3 id="docs-heading" class="text-lg font-semibold text-gray-900">
          {{ mode === 'patient' ? 'My documents' : 'Patient documents' }}
        </h3>
        <p class="text-sm text-gray-500">
          {{ mode === 'patient'
              ? 'Lab reports, scans, prescriptions and other records. Only you and your doctors can open them.'
              : 'Uploaded by the patient. Read-only.' }}
        </p>
      </div>
      <div class="flex gap-2" *ngIf="mode === 'patient'">
        <button type="button" (click)="toggleHistory()"
                class="px-3 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">
          <i class="fas fa-history mr-1" aria-hidden="true"></i> Who viewed
        </button>
        <button type="button" (click)="showForm = !showForm"
                class="px-3 py-2 text-sm rounded-lg bg-teal-600 text-white hover:bg-teal-700">
          <i class="fas" [class.fa-plus]="!showForm" [class.fa-times]="showForm" aria-hidden="true"></i>
          {{ showForm ? ' Cancel' : ' Add document' }}
        </button>
      </div>
    </div>

    <div *ngIf="message" class="mb-4 rounded-md px-3 py-2 text-sm"
         [ngClass]="messageIsError ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'"
         role="status">{{ message }}</div>

    <!-- Upload form (patients) -->
    <form *ngIf="mode === 'patient' && showForm" (ngSubmit)="submit()" #f="ngForm"
          class="mb-6 rounded-lg border border-teal-100 bg-teal-50/40 p-4 grid gap-3 md:grid-cols-2">
      <div class="md:col-span-2">
        <label for="doc-file" class="block text-sm font-medium text-gray-700 mb-1">File (PDF, JPG or PNG, up to 10 MB) *</label>
        <input id="doc-file" type="file" [accept]="accept" (change)="onFile($event)" required
               class="block w-full text-sm text-gray-700 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:bg-teal-600 file:text-white">
        <p *ngIf="file" class="mt-1 text-xs text-gray-500">{{ file.name }} · {{ formatSize(file.size) }}</p>
      </div>
      <div>
        <label for="doc-title" class="block text-sm font-medium text-gray-700 mb-1">Title *</label>
        <input id="doc-title" name="title" [(ngModel)]="form.title" required maxlength="200" placeholder="e.g. HbA1c blood test"
               class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
      </div>
      <div>
        <label for="doc-type" class="block text-sm font-medium text-gray-700 mb-1">Type *</label>
        <select id="doc-type" name="docType" [(ngModel)]="form.docType" required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
          <option *ngFor="let t of types" [value]="t">{{ labels[t] }}</option>
        </select>
      </div>
      <div>
        <label for="doc-date" class="block text-sm font-medium text-gray-700 mb-1">Date of test / visit</label>
        <input id="doc-date" type="date" name="recordDate" [(ngModel)]="form.recordDate" [max]="today"
               class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
      </div>
      <div>
        <label for="doc-source" class="block text-sm font-medium text-gray-700 mb-1">From (hospital, lab or doctor)</label>
        <input id="doc-source" name="source" [(ngModel)]="form.source" maxlength="200" placeholder="e.g. City Diagnostics"
               class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
      </div>
      <div class="md:col-span-2">
        <label for="doc-note" class="block text-sm font-medium text-gray-700 mb-1">Note</label>
        <textarea id="doc-note" name="note" [(ngModel)]="form.note" rows="2" maxlength="2000" placeholder="Optional, e.g. fasting sample"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"></textarea>
      </div>
      <label class="md:col-span-2 flex items-start gap-2 text-sm text-gray-700">
        <input type="checkbox" name="consent" [(ngModel)]="form.consent" class="mt-1">
        <span>I agree to share this document with the doctors I book appointments with. Hospital administrators cannot open it.</span>
      </label>
      <div class="md:col-span-2 flex justify-end">
        <button type="submit" [disabled]="uploading || !file || !form.title.trim() || !form.consent"
                class="px-4 py-2 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50">
          {{ uploading ? 'Uploading…' : 'Upload document' }}
        </button>
      </div>
    </form>

    <!-- Who viewed (patients) -->
    <div *ngIf="mode === 'patient' && showHistory" class="mb-6 rounded-lg border border-gray-200 p-4">
      <h4 class="text-sm font-semibold text-gray-800 mb-2">Who opened your documents</h4>
      <p *ngIf="history.length === 0" class="text-sm text-gray-500">No activity yet.</p>
      <ul class="divide-y divide-gray-100 text-sm max-h-64 overflow-auto">
        <li *ngFor="let e of history" class="py-2 flex flex-wrap justify-between gap-2">
          <span><span class="font-medium">{{ e.viewerRole === 'DOCTOR' ? 'Dr. ' : '' }}{{ e.viewerName }}</span>
            {{ actionLabel(e.action) }} <span class="italic">{{ e.documentTitle }}</span></span>
          <span class="text-gray-500">{{ e.accessedAt | date:'MMM d, y, h:mm a' }}</span>
        </li>
      </ul>
    </div>

    <!-- List -->
    <p *ngIf="loading" class="text-sm text-gray-500">Loading documents…</p>
    <p *ngIf="!loading && documents.length === 0" class="text-sm text-gray-500">
      {{ mode === 'patient' ? 'You haven\\'t added any documents yet.' : 'This patient hasn\\'t uploaded any documents.' }}
    </p>
    <ul *ngIf="!loading && documents.length > 0" class="divide-y divide-gray-100">
      <li *ngFor="let d of documents" class="py-3 flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
               [ngClass]="d.mimeType === 'application/pdf' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'">
            <i class="fas" [ngClass]="d.mimeType === 'application/pdf' ? 'fa-file-pdf' : 'fa-file-image'" aria-hidden="true"></i>
          </div>
          <div class="min-w-0">
            <p class="font-medium text-gray-900 break-words">{{ d.title }}</p>
            <p class="text-xs text-gray-500">
              <span class="inline-block px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 mr-1">{{ labels[d.docType] }}</span>
              {{ d.recordDate ? (d.recordDate | date:'MMM d, y') : 'No date' }}
              <span *ngIf="d.source"> · {{ d.source }}</span>
              · {{ formatSize(d.sizeBytes) }}
            </p>
            <p *ngIf="d.note" class="text-xs text-gray-600 mt-1 break-words">{{ d.note }}</p>
          </div>
        </div>
        <div class="flex gap-2 text-sm">
          <button type="button" (click)="open(d)" class="px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-50"
                  [attr.aria-label]="'View ' + d.title">View</button>
          <button type="button" (click)="download(d)" class="px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-50"
                  [attr.aria-label]="'Download ' + d.title">Download</button>
          <button *ngIf="mode === 'patient'" type="button" (click)="remove(d)"
                  class="px-3 py-1.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                  [attr.aria-label]="'Delete ' + d.title">Delete</button>
        </div>
      </li>
    </ul>
  </section>
  `
})
export class PatientDocumentsComponent implements OnInit, OnChanges, OnDestroy {
  @Input() mode: 'patient' | 'doctor' = 'patient';
  /** Required in doctor mode */
  @Input() patientId?: string;

  private service = inject(MedicalDocumentService);

  readonly labels = DOCUMENT_TYPE_LABELS;
  readonly types = Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[];
  readonly accept = MedicalDocumentService.ACCEPT;
  readonly today = new Date().toISOString().slice(0, 10);

  documents: MedicalDocument[] = [];
  history: DocumentAccessEntry[] = [];
  loading = false;
  uploading = false;
  showForm = false;
  showHistory = false;
  message = '';
  messageIsError = false;
  file: File | null = null;
  form = this.emptyForm();
  private objectUrls: string[] = [];

  ngOnInit(): void { this.load(); }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['patientId'] && !changes['patientId'].firstChange) this.load();
  }

  ngOnDestroy(): void { this.objectUrls.forEach(u => URL.revokeObjectURL(u)); }

  private emptyForm() {
    return { title: '', docType: 'LAB_REPORT' as DocumentType, recordDate: '', source: '', note: '', consent: false };
  }

  private notify(text: string, isError = false): void {
    this.message = text;
    this.messageIsError = isError;
    if (!isError) setTimeout(() => { if (this.message === text) this.message = ''; }, 4000);
  }

  load(): void {
    if (this.mode === 'doctor' && !this.patientId) return;
    this.loading = true;
    this.service.list(this.mode === 'doctor' ? this.patientId : undefined).subscribe({
      next: (docs) => { this.documents = docs; this.loading = false; },
      error: (e: Error) => { this.loading = false; this.notify(e.message, true); }
    });
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const chosen = input.files && input.files[0];
    this.file = null;
    if (!chosen) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(chosen.type)) {
      this.notify('Only PDF, JPG and PNG files are accepted.', true);
      input.value = '';
      return;
    }
    if (chosen.size > MedicalDocumentService.MAX_BYTES) {
      this.notify('That file is larger than 10 MB.', true);
      input.value = '';
      return;
    }
    this.message = '';
    this.file = chosen;
    if (!this.form.title.trim()) this.form.title = chosen.name.replace(/\.[^.]+$/, '');
  }

  submit(): void {
    if (!this.file) return;
    this.uploading = true;
    this.service.upload({
      file: this.file, title: this.form.title.trim(), docType: this.form.docType,
      recordDate: this.form.recordDate || undefined, source: this.form.source.trim() || undefined,
      note: this.form.note.trim() || undefined, consent: this.form.consent
    }).subscribe({
      next: (doc) => {
        this.uploading = false;
        this.documents = [doc, ...this.documents];
        this.form = this.emptyForm();
        this.file = null;
        this.showForm = false;
        this.notify(`"${doc.title}" uploaded.`);
      },
      error: (e: Error) => { this.uploading = false; this.notify(e.message, true); }
    });
  }

  open(d: MedicalDocument): void {
    // Open the tab now (while the click still counts) to avoid popup blockers
    const tab = window.open('', '_blank');
    this.service.getFile(d.id).subscribe({
      next: (blob) => {
        const url = this.track(URL.createObjectURL(blob));
        if (tab) { tab.location.href = url; } else { this.saveBlob(url, d.fileName); }
      },
      error: (e: Error) => { tab?.close(); this.notify(e.message, true); }
    });
  }

  download(d: MedicalDocument): void {
    this.service.getFile(d.id, true).subscribe({
      next: (blob) => this.saveBlob(this.track(URL.createObjectURL(blob)), d.fileName),
      error: (e: Error) => this.notify(e.message, true)
    });
  }

  remove(d: MedicalDocument): void {
    if (!confirm(`Delete "${d.title}"? This can't be undone.`)) return;
    this.service.delete(d.id).subscribe({
      next: () => {
        this.documents = this.documents.filter(x => x.id !== d.id);
        this.notify(`"${d.title}" deleted.`);
      },
      error: (e: Error) => this.notify(e.message, true)
    });
  }

  toggleHistory(): void {
    this.showHistory = !this.showHistory;
    if (this.showHistory) {
      this.service.accessLog().subscribe({
        next: (h) => this.history = h,
        error: (e: Error) => this.notify(e.message, true)
      });
    }
  }

  actionLabel(action: DocumentAccessEntry['action']): string {
    return { VIEW: 'viewed', DOWNLOAD: 'downloaded', UPLOAD: 'uploaded', DELETE: 'deleted' }[action];
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private saveBlob(url: string, fileName: string): void {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  private track(url: string): string {
    this.objectUrls.push(url);
    // Free the memory after a while; the opened tab keeps its own copy
    setTimeout(() => {
      URL.revokeObjectURL(url);
      this.objectUrls = this.objectUrls.filter(u => u !== url);
    }, 5 * 60 * 1000);
    return url;
  }
}
