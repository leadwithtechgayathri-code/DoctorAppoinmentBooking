import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import {
  ClinicalService, DOSAGE_FORM_LABELS, FREQUENCY_LABELS, Prescription, PrescriptionItem, TIMING_LABELS
} from '../../core/services/clinical.service';

/**
 * Prescriptions for a patient (or for one appointment). Patients and doctors
 * read them; the prescribing doctor can cancel (cancelled ones stay visible).
 */
@Component({
  selector: 'app-prescription-list',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 md:p-6" aria-labelledby="rx-h">
    <div class="mb-4">
      <h3 id="rx-h" class="text-lg font-semibold text-gray-900">{{ heading }}</h3>
      <p *ngIf="!appointmentId" class="text-sm text-gray-500">Medicines prescribed by your doctors, newest first.</p>
    </div>

    <div *ngIf="message" class="mb-4 rounded-md px-3 py-2 text-sm" role="status"
         [ngClass]="isError ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'">{{ message }}</div>

    <p *ngIf="loading" class="text-sm text-gray-500">Loading…</p>
    <p *ngIf="!loading && list.length === 0" class="text-sm text-gray-500">{{ emptyText }}</p>

    <article *ngFor="let p of list" class="rounded-lg border p-4 mb-3 last:mb-0"
             [ngClass]="p.status === 'CANCELLED' ? 'border-gray-200 bg-gray-50 opacity-75' : 'border-teal-100'">
      <header class="flex flex-wrap items-start justify-between gap-2 mb-2">
        <div>
          <p class="font-semibold text-gray-900">{{ p.diagnosis }}</p>
          <p class="text-xs text-gray-500">
            Dr. {{ p.doctorName }} · {{ p.doctorDepartment }} · {{ p.createdAt | date:'MMM d, y' }}
            <span *ngIf="p.appointmentDate"> · visit on {{ p.appointmentDate | date:'MMM d, y' }}</span>
          </p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs px-2 py-0.5 rounded-full"
                [ngClass]="p.status === 'ACTIVE' ? 'bg-green-50 text-green-800' : 'bg-gray-200 text-gray-700'">
            {{ p.status === 'ACTIVE' ? 'Active' : 'Cancelled' }}</span>
          <button *ngIf="canCancel(p)" type="button" (click)="cancel(p)"
                  class="text-xs text-red-700 hover:underline">Cancel prescription</button>
        </div>
      </header>

      <p *ngIf="p.status === 'CANCELLED'" class="text-xs text-gray-600 mb-2">
        Cancelled {{ p.cancelledAt | date:'MMM d, y' }}: {{ p.cancelledReason }}</p>

      <div class="overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead>
            <tr class="text-left text-xs uppercase text-gray-500 border-b">
              <th class="py-1.5 pr-3">Medicine</th><th class="py-1.5 pr-3">Dose</th>
              <th class="py-1.5 pr-3">How often</th><th class="py-1.5 pr-3">When</th><th class="py-1.5">For</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let it of p.items" class="border-b last:border-0 align-top">
              <td class="py-1.5 pr-3">
                <span class="font-medium">{{ it.medicineName }}</span> <span class="text-gray-500">{{ it.strength || '' }}</span>
                <div class="text-xs text-gray-500">{{ formLabels[it.dosageForm] }}<span *ngIf="it.instructions"> · {{ it.instructions }}</span></div>
              </td>
              <td class="py-1.5 pr-3 whitespace-nowrap">{{ it.dose }}</td>
              <td class="py-1.5 pr-3 whitespace-nowrap">{{ freqLabels[it.frequency] }}</td>
              <td class="py-1.5 pr-3 whitespace-nowrap">{{ timingLabels[it.timing] }}</td>
              <td class="py-1.5 whitespace-nowrap">{{ duration(it) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p *ngIf="p.advice" class="mt-2 text-sm text-gray-700"><span class="font-medium">Advice:</span> {{ p.advice }}</p>
      <p *ngIf="p.followUpDate" class="mt-1 text-sm text-gray-700"><span class="font-medium">Follow-up:</span> {{ p.followUpDate | date:'MMM d, y' }}</p>
    </article>
  </section>
  `
})
export class PrescriptionListComponent implements OnInit, OnChanges {
  /** Show all prescriptions of this patient ('me' for the logged-in patient)... */
  @Input() patientId?: string;
  /** ...or only those of one appointment */
  @Input() appointmentId?: string;
  @Input() heading = 'Prescriptions';
  @Input() emptyText = 'No prescriptions yet.';
  /** Emits after load/cancel so a parent can react (e.g. show "write prescription") */
  @Output() loaded = new EventEmitter<Prescription[]>();

  private clinical = inject(ClinicalService);
  private auth = inject(AuthService);
  private readonly me = this.auth.currentUserValue;

  readonly freqLabels = FREQUENCY_LABELS;
  readonly timingLabels = TIMING_LABELS;
  readonly formLabels = DOSAGE_FORM_LABELS;

  list: Prescription[] = [];
  loading = false;
  message = '';
  isError = false;

  ngOnInit(): void { this.load(); }
  ngOnChanges(c: SimpleChanges): void {
    if ((c['patientId'] && !c['patientId'].firstChange) || (c['appointmentId'] && !c['appointmentId'].firstChange)) this.load();
  }

  load(): void {
    const source = this.appointmentId
      ? this.clinical.appointmentPrescriptions(this.appointmentId)
      : this.patientId ? this.clinical.prescriptions(this.patientId) : null;
    if (!source) return;
    this.loading = true;
    source.subscribe({
      next: (l) => { this.list = l; this.loading = false; this.loaded.emit(l); },
      error: (e: Error) => { this.loading = false; this.message = e.message; this.isError = true; }
    });
  }

  /** In this app a doctor's user id is also their doctor id */
  canCancel(p: Prescription): boolean {
    return p.status === 'ACTIVE' && this.me?.role === 'DOCTOR' && p.doctorId === this.me.id;
  }

  cancel(p: Prescription): void {
    const reason = prompt('Why are you cancelling this prescription? (e.g. dose change, side effects)');
    if (reason === null) return;
    if (!reason.trim()) { this.message = 'A reason is required to cancel.'; this.isError = true; return; }
    this.clinical.cancelPrescription(p.id, reason.trim()).subscribe({
      next: () => { this.message = 'Prescription cancelled.'; this.isError = false; this.load(); },
      error: (e: Error) => { this.message = e.message; this.isError = true; }
    });
  }

  duration(it: PrescriptionItem): string {
    if (it.frequency === 'STAT') return 'One dose';
    if (it.durationDays === null) return 'Ongoing';
    if (it.durationDays % 7 === 0 && it.durationDays >= 14) return `${it.durationDays / 7} weeks`;
    return `${it.durationDays} day${it.durationDays === 1 ? '' : 's'}`;
  }
}
