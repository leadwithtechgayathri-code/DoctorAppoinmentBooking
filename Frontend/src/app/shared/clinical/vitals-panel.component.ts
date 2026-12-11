import { Component, Input, OnChanges, OnInit, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ClinicalService, NewVital, SUGAR_CONTEXT_LABELS, SugarContext, Vital } from '../../core/services/clinical.service';

/**
 * Vital signs for one patient: history table plus an "add reading" form.
 * Doctors record readings (optionally tied to an appointment); patients can log
 * home readings, shown as "Self-reported". Only the recorder can delete an entry.
 */
@Component({
  selector: 'app-vitals-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 md:p-6" aria-labelledby="vitals-h">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div>
        <h3 id="vitals-h" class="text-lg font-semibold text-gray-900">Vitals</h3>
        <p class="text-sm text-gray-500">Blood pressure, pulse, temperature, oxygen, weight and blood sugar.</p>
      </div>
      <button *ngIf="canAdd" type="button" (click)="toggleForm()"
              class="px-3 py-2 text-sm rounded-lg bg-teal-600 text-white hover:bg-teal-700">
        <i class="fas" [class.fa-plus]="!showForm" [class.fa-times]="showForm" aria-hidden="true"></i>
        {{ showForm ? ' Cancel' : (isPatient ? ' Log a reading' : ' Record vitals') }}
      </button>
    </div>

    <div *ngIf="message" class="mb-4 rounded-md px-3 py-2 text-sm" role="status"
         [ngClass]="isError ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'">{{ message }}</div>

    <form *ngIf="showForm" (ngSubmit)="save()" class="mb-6 rounded-lg border border-teal-100 bg-teal-50/40 p-4">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label class="text-sm text-gray-700 sm:col-span-2">Measured at
          <input type="datetime-local" name="measuredAt" [(ngModel)]="f.measuredAt" [max]="nowLocal" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">BP systolic (mmHg)
          <input type="number" name="sys" [(ngModel)]="f.systolicBp" min="50" max="260" placeholder="120" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">BP diastolic (mmHg)
          <input type="number" name="dia" [(ngModel)]="f.diastolicBp" min="30" max="160" placeholder="80" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Pulse (bpm)
          <input type="number" name="pulse" [(ngModel)]="f.pulse" min="20" max="250" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Temperature (°C)
          <input type="number" step="0.1" name="temp" [(ngModel)]="f.temperatureC" min="30" max="45" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">SpO₂ (%)
          <input type="number" name="spo2" [(ngModel)]="f.spo2" min="50" max="100" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Respiratory rate (/min)
          <input type="number" name="rr" [(ngModel)]="f.respiratoryRate" min="5" max="80" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Weight (kg)
          <input type="number" step="0.1" name="weight" [(ngModel)]="f.weightKg" min="0.5" max="400" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Height (cm)
          <input type="number" step="0.1" name="height" [(ngModel)]="f.heightCm" min="30" max="250" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Blood sugar (mg/dL)
          <input type="number" name="sugar" [(ngModel)]="f.bloodSugarMgDl" min="20" max="800" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Sugar taken
          <select name="ctx" [(ngModel)]="f.sugarContext" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
            <option [ngValue]="null">—</option>
            <option *ngFor="let c of sugarContexts" [ngValue]="c">{{ sugarLabels[c] }}</option>
          </select>
        </label>
        <label class="text-sm text-gray-700 sm:col-span-2 lg:col-span-4">Note
          <input name="note" [(ngModel)]="f.note" maxlength="500" placeholder="Optional" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
      </div>
      <div class="mt-3 flex justify-end">
        <button type="submit" [disabled]="saving" class="px-4 py-2 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50">
          {{ saving ? 'Saving…' : 'Save reading' }}
        </button>
      </div>
    </form>

    <p *ngIf="loading" class="text-sm text-gray-500">Loading…</p>
    <p *ngIf="!loading && vitals.length === 0" class="text-sm text-gray-500">No readings yet.</p>

    <div *ngIf="!loading && vitals.length > 0" class="overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead>
          <tr class="text-left text-xs uppercase text-gray-500 border-b">
            <th class="py-2 pr-3">When</th><th class="py-2 pr-3">BP</th><th class="py-2 pr-3">Pulse</th>
            <th class="py-2 pr-3">Temp</th><th class="py-2 pr-3">SpO₂</th><th class="py-2 pr-3">Weight / BMI</th>
            <th class="py-2 pr-3">Sugar</th><th class="py-2 pr-3">By</th><th class="py-2"></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let v of vitals" class="border-b last:border-0 align-top">
            <td class="py-2 pr-3 whitespace-nowrap">{{ v.measuredAt | date:'MMM d, y, h:mm a' }}
              <div *ngIf="v.note" class="text-xs text-gray-500 max-w-xs whitespace-normal">{{ v.note }}</div></td>
            <td class="py-2 pr-3 whitespace-nowrap" [ngClass]="bpClass(v)">
              {{ v.systolicBp !== null ? v.systolicBp + '/' + v.diastolicBp : '—' }}</td>
            <td class="py-2 pr-3" [ngClass]="flagClass(v.pulse, 60, 100)">{{ v.pulse ?? '—' }}</td>
            <td class="py-2 pr-3" [ngClass]="flagClass(v.temperatureC, 36.1, 37.5)">{{ v.temperatureC !== null ? v.temperatureC + '°C' : '—' }}</td>
            <td class="py-2 pr-3" [ngClass]="flagClass(v.spo2, 95, null)">{{ v.spo2 !== null ? v.spo2 + '%' : '—' }}</td>
            <td class="py-2 pr-3 whitespace-nowrap">{{ v.weightKg !== null ? v.weightKg + ' kg' : '—' }}
              <span *ngIf="bmi(v) as b" class="text-xs text-gray-500"> · BMI {{ b }}</span></td>
            <td class="py-2 pr-3 whitespace-nowrap" [ngClass]="sugarClass(v)">
              {{ v.bloodSugarMgDl !== null ? v.bloodSugarMgDl + ' mg/dL' : '—' }}
              <div *ngIf="v.sugarContext" class="text-xs text-gray-500">{{ sugarLabels[v.sugarContext] }}</div></td>
            <td class="py-2 pr-3 whitespace-nowrap">
              <span class="inline-block px-2 py-0.5 rounded-full text-xs"
                    [ngClass]="v.source === 'PATIENT' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'">
                {{ v.source === 'PATIENT' ? 'Self-reported' : 'Dr. ' + v.recordedByName }}</span></td>
            <td class="py-2 text-right">
              <button *ngIf="v.recordedBy === myUserId" type="button" (click)="remove(v)"
                      class="text-xs text-red-700 hover:underline" [attr.aria-label]="'Delete reading from ' + (v.measuredAt | date:'MMM d')">Delete</button></td>
          </tr>
        </tbody>
      </table>
      <p class="mt-2 text-xs text-gray-500">Red = outside the usual adult range (BP ≥ 140/90, pulse outside 60–100, SpO₂ &lt; 95%, fasting sugar ≥ 126). A guide only, not a diagnosis.</p>
    </div>
  </section>
  `
})
export class VitalsPanelComponent implements OnInit, OnChanges {
  /** Patient id, or 'me' for the logged-in patient */
  @Input({ required: true }) patientId!: string;
  /** When set, new readings are linked to this appointment */
  @Input() appointmentId?: string;
  @Input() canAdd = true;

  private clinical = inject(ClinicalService);
  private auth = inject(AuthService);

  readonly sugarContexts: SugarContext[] = ['FASTING', 'RANDOM', 'POST_MEAL'];
  readonly sugarLabels = SUGAR_CONTEXT_LABELS;
  readonly myUserId = this.auth.currentUserValue?.id;
  readonly isPatient = this.auth.currentUserValue?.role === 'PATIENT';

  vitals: Vital[] = [];
  loading = false;
  saving = false;
  showForm = false;
  message = '';
  isError = false;
  nowLocal = this.localNow();
  f = this.emptyForm();
  private latestHeight: number | null = null;

  ngOnInit(): void { this.load(); }
  ngOnChanges(c: SimpleChanges): void { if (c['patientId'] && !c['patientId'].firstChange) this.load(); }

  private localNow(): string {
    const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
  private emptyForm() {
    return {
      measuredAt: this.localNow(), systolicBp: null as number | null, diastolicBp: null as number | null,
      pulse: null as number | null, temperatureC: null as number | null, spo2: null as number | null,
      respiratoryRate: null as number | null, weightKg: null as number | null, heightCm: null as number | null,
      bloodSugarMgDl: null as number | null, sugarContext: null as SugarContext | null, note: ''
    };
  }
  private notify(m: string, err = false): void {
    this.message = m; this.isError = err;
    if (!err) setTimeout(() => { if (this.message === m) this.message = ''; }, 4000);
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    if (this.showForm) { this.f = this.emptyForm(); this.nowLocal = this.localNow(); }
  }

  load(): void {
    if (!this.patientId) return;
    this.loading = true;
    this.clinical.vitals(this.patientId).subscribe({
      next: (v) => {
        this.vitals = v; this.loading = false;
        this.latestHeight = v.find(x => x.heightCm !== null)?.heightCm ?? null;
      },
      error: (e: Error) => { this.loading = false; this.notify(e.message, true); }
    });
  }

  save(): void {
    const body: NewVital = { measuredAt: new Date(this.f.measuredAt).toISOString(), appointmentId: this.appointmentId };
    const numeric = ['systolicBp', 'diastolicBp', 'pulse', 'temperatureC', 'spo2', 'respiratoryRate', 'weightKg', 'heightCm', 'bloodSugarMgDl'] as const;
    for (const k of numeric) { const val = this.f[k]; if (val !== null && val !== undefined && String(val) !== '') (body as any)[k] = Number(val); }
    if (this.f.sugarContext) body.sugarContext = this.f.sugarContext;
    if (this.f.note.trim()) body.note = this.f.note.trim();
    this.saving = true;
    this.clinical.addVital(this.patientId, body).subscribe({
      next: (v) => {
        this.saving = false; this.showForm = false;
        this.vitals = [v, ...this.vitals].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
        if (v.heightCm !== null) this.latestHeight = v.heightCm;
        this.notify('Reading saved.');
      },
      error: (e: Error) => { this.saving = false; this.notify(e.message, true); }
    });
  }

  remove(v: Vital): void {
    if (!confirm('Delete this reading?')) return;
    this.clinical.deleteVital(v.id).subscribe({
      next: () => { this.vitals = this.vitals.filter(x => x.id !== v.id); this.notify('Reading deleted.'); },
      error: (e: Error) => this.notify(e.message, true)
    });
  }

  bmi(v: Vital): string | null {
    const h = v.heightCm ?? this.latestHeight;
    if (v.weightKg === null || !h) return null;
    return (v.weightKg / Math.pow(h / 100, 2)).toFixed(1);
  }
  flagClass(value: number | null, low: number | null, high: number | null): string {
    if (value === null) return '';
    if ((low !== null && value < low) || (high !== null && value > high)) return 'text-red-700 font-semibold';
    return '';
  }
  bpClass(v: Vital): string {
    if (v.systolicBp === null || v.diastolicBp === null) return '';
    if (v.systolicBp >= 140 || v.diastolicBp >= 90 || v.systolicBp < 90 || v.diastolicBp < 60) return 'text-red-700 font-semibold';
    return '';
  }
  sugarClass(v: Vital): string {
    const s = v.bloodSugarMgDl;
    if (s === null) return '';
    const high = v.sugarContext === 'FASTING' ? s >= 126 : s >= 200;
    return high || s < 70 ? 'text-red-700 font-semibold' : '';
  }
}
