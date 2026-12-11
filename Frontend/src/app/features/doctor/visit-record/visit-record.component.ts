import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { Appointment } from '../../../core/models/appointment.model';
import {
  ClinicalService, DOSAGE_FORM_LABELS, DosageForm, FREQUENCY_LABELS, Frequency, Prescription,
  PrescriptionItem, TIMING_LABELS, Timing
} from '../../../core/services/clinical.service';
import { VitalsPanelComponent } from '../../../shared/clinical/vitals-panel.component';
import { LabResultsPanelComponent } from '../../../shared/clinical/lab-results-panel.component';
import { PrescriptionListComponent } from '../../../shared/clinical/prescription-list.component';

/**
 * Doctor's page for one appointment: record vitals, enter lab results and write
 * the prescription (diagnosis + medicines), with the patient's history alongside.
 */
@Component({
  selector: 'app-visit-record',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VitalsPanelComponent, LabResultsPanelComponent, PrescriptionListComponent],
  template: `
  <div class="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
    <a routerLink="/doctor/appointments" class="inline-flex items-center gap-2 text-sm text-teal-700 hover:underline">
      <i class="fas fa-arrow-left" aria-hidden="true"></i> Back to appointments</a>

    <p *ngIf="loadError" class="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{{ loadError }}</p>
    <p *ngIf="!appointment && !loadError" class="text-sm text-gray-500">Loading appointment…</p>

    <ng-container *ngIf="appointment as a">
      <header class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 md:p-6">
        <h1 class="text-2xl font-bold text-gray-900">Visit: {{ a.patientName }}</h1>
        <p class="text-sm text-gray-600 mt-1">
          {{ a.appointmentDate | date:'EEEE, MMM d, y' }} at {{ time12(a.appointmentTime) }}
          · {{ a.purpose }} · <span class="font-medium">{{ a.status }}</span>
        </p>
        <p class="text-xs text-gray-500 mt-1">Patient ID {{ a.patientId }} · Appointment {{ a.id }}</p>
      </header>

      <!-- Prescription for this visit -->
      <section class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 md:p-6" aria-labelledby="newrx-h">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="newrx-h" class="text-lg font-semibold text-gray-900">Prescription for this visit</h2>
            <p class="text-sm text-gray-500">Diagnosis, medicines, advice and follow-up.</p>
          </div>
          <button *ngIf="!hasActive && !showRxForm && a.status !== 'CANCELLED'" type="button" (click)="startRx()"
                  class="px-3 py-2 text-sm rounded-lg bg-teal-600 text-white hover:bg-teal-700">
            <i class="fas fa-prescription" aria-hidden="true"></i> Write prescription</button>
        </div>
        <p *ngIf="a.status === 'CANCELLED'" class="mt-3 text-sm text-gray-600">This appointment was cancelled, so no prescription can be written.</p>

        <div *ngIf="rxMessage" class="mt-4 rounded-md px-3 py-2 text-sm" role="status"
             [ngClass]="rxError ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'">{{ rxMessage }}</div>

        <form *ngIf="showRxForm" (ngSubmit)="saveRx()" class="mt-4 space-y-4">
          <label class="block text-sm text-gray-700">Diagnosis *
            <input name="diagnosis" [(ngModel)]="rx.diagnosis" required maxlength="500"
                   placeholder="e.g. Type 2 diabetes mellitus; vitamin D deficiency"
                   class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
          </label>

          <fieldset class="rounded-lg border border-gray-200 p-3">
            <legend class="px-1 text-sm font-medium text-gray-800">Medicines</legend>
            <div *ngFor="let it of rx.items; let i = index" class="grid gap-2 sm:grid-cols-6 items-end border-b last:border-0 pb-3 mb-3 last:mb-0">
              <label class="text-sm text-gray-700 sm:col-span-2">Medicine {{ i + 1 }} *
                <input [name]="'name' + i" [(ngModel)]="it.medicineName" maxlength="120" placeholder="e.g. Metformin"
                       class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"></label>
              <label class="text-sm text-gray-700">Strength
                <input [name]="'str' + i" [(ngModel)]="it.strength" maxlength="50" placeholder="500 mg"
                       class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"></label>
              <label class="text-sm text-gray-700">Form *
                <select [name]="'form' + i" [(ngModel)]="it.dosageForm" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
                  <option *ngFor="let f of forms" [ngValue]="f">{{ formLabels[f] }}</option></select></label>
              <label class="text-sm text-gray-700">Dose *
                <input [name]="'dose' + i" [(ngModel)]="it.dose" maxlength="50" placeholder="1 tablet"
                       class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"></label>
              <label class="text-sm text-gray-700">How often *
                <select [name]="'freq' + i" [(ngModel)]="it.frequency" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
                  <option *ngFor="let f of frequencies" [ngValue]="f">{{ freqLabels[f] }}</option></select></label>
              <label class="text-sm text-gray-700">When
                <select [name]="'timing' + i" [(ngModel)]="it.timing" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
                  <option *ngFor="let t of timings" [ngValue]="t">{{ timingLabels[t] }}</option></select></label>
              <label class="text-sm text-gray-700">Days
                <input type="number" min="1" max="365" [name]="'days' + i" [(ngModel)]="it.durationDays" placeholder="Ongoing"
                       class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"></label>
              <label class="text-sm text-gray-700 sm:col-span-3">Instructions
                <input [name]="'instr' + i" [(ngModel)]="it.instructions" maxlength="300" placeholder="Optional, e.g. with milk"
                       class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"></label>
              <button type="button" *ngIf="rx.items.length > 1" (click)="rx.items.splice(i, 1)"
                      class="text-sm text-red-700 hover:underline justify-self-start pb-2" [attr.aria-label]="'Remove medicine ' + (i + 1)">Remove</button>
            </div>
            <button type="button" (click)="rx.items.push(newItem())" class="text-sm text-teal-700 hover:underline">+ Add medicine</button>
          </fieldset>

          <div class="grid gap-3 sm:grid-cols-3">
            <label class="text-sm text-gray-700 sm:col-span-2">Advice
              <textarea name="advice" [(ngModel)]="rx.advice" rows="2" maxlength="2000" placeholder="Diet, exercise, warning signs…"
                        class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"></textarea></label>
            <label class="text-sm text-gray-700">Follow-up date
              <input type="date" name="followUp" [(ngModel)]="rx.followUpDate" [min]="today"
                     class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"></label>
          </div>

          <div class="flex justify-end gap-2">
            <button type="button" (click)="showRxForm = false" class="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" [disabled]="savingRx" class="px-4 py-2 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50">
              {{ savingRx ? 'Saving…' : 'Save prescription' }}</button>
          </div>
        </form>

        <div class="mt-4">
          <app-prescription-list #visitRx [appointmentId]="a.id" heading="Prescriptions for this visit"
                                 emptyText="No prescription written for this visit yet." (loaded)="onVisitRx($event)"></app-prescription-list>
        </div>
      </section>

      <app-vitals-panel [patientId]="a.patientId" [appointmentId]="a.id"></app-vitals-panel>
      <app-lab-results-panel [patientId]="a.patientId" [appointmentId]="a.id"></app-lab-results-panel>
      <app-prescription-list #historyRx [patientId]="a.patientId" heading="All prescriptions for this patient"
                             emptyText="No earlier prescriptions."></app-prescription-list>
    </ng-container>
  </div>
  `
})
export class VisitRecordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private appointments = inject(AppointmentService);
  private clinical = inject(ClinicalService);

  @ViewChild('visitRx') visitRx?: PrescriptionListComponent;
  @ViewChild('historyRx') historyRx?: PrescriptionListComponent;

  readonly forms = Object.keys(DOSAGE_FORM_LABELS) as DosageForm[];
  readonly frequencies = Object.keys(FREQUENCY_LABELS) as Frequency[];
  readonly timings = Object.keys(TIMING_LABELS) as Timing[];
  readonly formLabels = DOSAGE_FORM_LABELS;
  readonly freqLabels = FREQUENCY_LABELS;
  readonly timingLabels = TIMING_LABELS;
  readonly today = new Date().toISOString().slice(0, 10);

  appointment: Appointment | null = null;
  loadError = '';
  hasActive = false;
  showRxForm = false;
  savingRx = false;
  rxMessage = '';
  rxError = false;
  rx = this.emptyRx();

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('appointmentId');
    const me = this.auth.currentUserValue;
    if (!id || !me) { this.loadError = 'Appointment not found.'; return; }
    this.appointments.getDoctorAppointments(me.id).subscribe({
      next: (list) => {
        this.appointment = list.find(a => a.id === id) ?? null;
        if (!this.appointment) this.loadError = 'This appointment was not found among your appointments.';
      },
      error: () => this.loadError = 'Could not load the appointment.'
    });
  }

  newItem(): PrescriptionItem {
    return { medicineName: '', strength: null, dosageForm: 'TABLET', dose: '1 tablet', frequency: 'BD', timing: 'AFTER_FOOD', durationDays: null, instructions: null };
  }
  private emptyRx() {
    return { diagnosis: '', advice: '', followUpDate: '', items: [this.newItem()] };
  }

  onVisitRx(list: Prescription[]): void { this.hasActive = list.some(p => p.status === 'ACTIVE'); }

  startRx(): void { this.rx = this.emptyRx(); this.rxMessage = ''; this.showRxForm = true; }

  saveRx(): void {
    if (!this.appointment) return;
    const items = this.rx.items
      .filter(it => it.medicineName.trim())
      .map(it => ({ ...it, medicineName: it.medicineName.trim(), strength: it.strength?.trim() || null,
                    instructions: it.instructions?.trim() || null,
                    durationDays: it.durationDays === null || String(it.durationDays) === '' ? null : Number(it.durationDays) }));
    this.savingRx = true;
    this.clinical.prescribe(this.appointment.id, {
      diagnosis: this.rx.diagnosis.trim(), advice: this.rx.advice.trim() || undefined,
      followUpDate: this.rx.followUpDate || undefined, items
    }).subscribe({
      next: () => {
        this.savingRx = false; this.showRxForm = false;
        this.rxMessage = 'Prescription saved. The patient can now see it.'; this.rxError = false;
        this.visitRx?.load(); this.historyRx?.load();
      },
      error: (e: Error) => { this.savingRx = false; this.rxMessage = e.message; this.rxError = true; }
    });
  }

  time12(t: string): string {
    const m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return t;
    const h = +m[1];
    return `${String(h % 12 || 12).padStart(2, '0')}:${m[2]} ${h >= 12 ? 'PM' : 'AM'}`;
  }
}
