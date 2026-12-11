import { Component, Input, OnChanges, OnInit, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ClinicalService, LabResult, LabTest, labFlag } from '../../core/services/clinical.service';

interface TestGroup {
  code: string;
  name: string;
  category: string;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  results: LabResult[];          // newest first
}

/**
 * Lab results for one patient, grouped by test with the latest value, its
 * change since the previous result and the full history. Doctors enter a lab
 * report (several values at once); patients can add values from their own
 * reports, marked "Self-reported".
 */
@Component({
  selector: 'app-lab-results-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section class="bg-white rounded-xl shadow-sm border border-gray-100 p-5 md:p-6" aria-labelledby="labs-h">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div>
        <h3 id="labs-h" class="text-lg font-semibold text-gray-900">Lab results</h3>
        <p class="text-sm text-gray-500">Blood sugar, cholesterol, kidney, liver, thyroid, vitamins and more.</p>
      </div>
      <button *ngIf="canAdd" type="button" (click)="toggleForm()"
              class="px-3 py-2 text-sm rounded-lg bg-teal-600 text-white hover:bg-teal-700">
        <i class="fas" [class.fa-plus]="!showForm" [class.fa-times]="showForm" aria-hidden="true"></i>
        {{ showForm ? ' Cancel' : ' Add lab report' }}
      </button>
    </div>

    <div *ngIf="message" class="mb-4 rounded-md px-3 py-2 text-sm" role="status"
         [ngClass]="isError ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'">{{ message }}</div>

    <form *ngIf="showForm" (ngSubmit)="save()" class="mb-6 rounded-lg border border-teal-100 bg-teal-50/40 p-4">
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="text-sm text-gray-700">Test date *
          <input type="date" name="testDate" [(ngModel)]="testDate" [max]="today" required class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
        <label class="text-sm text-gray-700">Lab
          <input name="labName" [(ngModel)]="labName" maxlength="200" placeholder="e.g. City Diagnostics" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
        </label>
      </div>
      <div class="mt-4 space-y-2">
        <div *ngFor="let row of rows; let i = index" class="flex flex-wrap items-end gap-2">
          <label class="text-sm text-gray-700 flex-1 min-w-[12rem]">Test {{ i + 1 }}
            <select [name]="'test' + i" [(ngModel)]="row.testCode" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
              <option value="">Choose a test…</option>
              <optgroup *ngFor="let cat of categories" [label]="cat">
                <option *ngFor="let t of testsIn(cat)" [value]="t.code">{{ t.name }} ({{ t.unit }})</option>
              </optgroup>
            </select>
          </label>
          <label class="text-sm text-gray-700 w-36">Value
            <input type="number" step="0.01" min="0" [name]="'value' + i" [(ngModel)]="row.value" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
          </label>
          <span class="text-sm text-gray-500 pb-2 w-24">{{ unitOf(row.testCode) }}</span>
          <button type="button" (click)="rows.splice(i, 1)" *ngIf="rows.length > 1"
                  class="pb-2 text-sm text-red-700 hover:underline" [attr.aria-label]="'Remove test ' + (i + 1)">Remove</button>
        </div>
        <button type="button" (click)="rows.push({ testCode: '', value: null })" class="text-sm text-teal-700 hover:underline">+ Add another test</button>
      </div>
      <label class="block mt-3 text-sm text-gray-700">Note
        <input name="note" [(ngModel)]="note" maxlength="500" placeholder="Optional" class="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md">
      </label>
      <div class="mt-3 flex justify-end">
        <button type="submit" [disabled]="saving" class="px-4 py-2 rounded-lg bg-teal-600 text-white font-medium hover:bg-teal-700 disabled:opacity-50">
          {{ saving ? 'Saving…' : 'Save results' }}
        </button>
      </div>
    </form>

    <p *ngIf="loading" class="text-sm text-gray-500">Loading…</p>
    <p *ngIf="!loading && groups.length === 0" class="text-sm text-gray-500">No lab results yet.</p>

    <ul *ngIf="!loading && groups.length > 0" class="divide-y divide-gray-100">
      <li *ngFor="let g of groups" class="py-3">
        <button type="button" (click)="toggle(g.code)" class="w-full flex flex-wrap items-center justify-between gap-2 text-left"
                [attr.aria-expanded]="expanded.has(g.code)">
          <span>
            <span class="font-medium text-gray-900">{{ g.name }}</span>
            <span class="ml-2 text-xs text-gray-500">{{ g.category }} · normal {{ rangeText(g) }}</span>
          </span>
          <span class="flex items-center gap-3 text-sm">
            <span [ngClass]="flagClass(g.results[0])" class="font-semibold">
              {{ g.results[0].value }} {{ g.unit }}
              <span *ngIf="flag(g.results[0]) as fl" class="ml-1 text-xs px-1.5 py-0.5 rounded bg-red-50">{{ fl }}</span>
            </span>
            <span *ngIf="g.results.length > 1" class="text-gray-500 whitespace-nowrap" [title]="'Previous: ' + g.results[1].value + ' ' + g.unit">
              <i class="fas" [ngClass]="trendIcon(g)" aria-hidden="true"></i> was {{ g.results[1].value }}
            </span>
            <span class="text-gray-400 whitespace-nowrap">{{ g.results[0].testDate | date:'MMM d, y' }}</span>
            <i class="fas text-gray-400" [ngClass]="expanded.has(g.code) ? 'fa-chevron-up' : 'fa-chevron-down'" aria-hidden="true"></i>
          </span>
        </button>
        <table *ngIf="expanded.has(g.code)" class="mt-2 w-full text-sm">
          <tbody>
            <tr *ngFor="let r of g.results" class="border-t">
              <td class="py-1.5 pr-3 whitespace-nowrap">{{ r.testDate | date:'MMM d, y' }}</td>
              <td class="py-1.5 pr-3" [ngClass]="flagClass(r)">{{ r.value }} {{ g.unit }}</td>
              <td class="py-1.5 pr-3 text-gray-500">{{ r.labName || '' }}</td>
              <td class="py-1.5 pr-3">
                <span class="inline-block px-2 py-0.5 rounded-full text-xs"
                      [ngClass]="r.source === 'PATIENT' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800'">
                  {{ r.source === 'PATIENT' ? 'Self-reported' : 'Dr. ' + r.recordedByName }}</span></td>
              <td class="py-1.5 text-right">
                <button *ngIf="r.recordedBy === myUserId" type="button" (click)="remove(r)" class="text-xs text-red-700 hover:underline">Delete</button></td>
            </tr>
          </tbody>
        </table>
      </li>
    </ul>
    <p *ngIf="groups.length > 0" class="mt-2 text-xs text-gray-500">"Normal" is a general adult range; labs and individual targets differ. A guide only, not a diagnosis.</p>
  </section>
  `
})
export class LabResultsPanelComponent implements OnInit, OnChanges {
  @Input({ required: true }) patientId!: string;
  @Input() appointmentId?: string;
  @Input() canAdd = true;

  private clinical = inject(ClinicalService);
  private auth = inject(AuthService);
  readonly myUserId = this.auth.currentUserValue?.id;
  readonly today = new Date().toISOString().slice(0, 10);

  tests: LabTest[] = [];
  categories: string[] = [];
  groups: TestGroup[] = [];
  expanded = new Set<string>();
  loading = false;
  saving = false;
  showForm = false;
  message = '';
  isError = false;
  testDate = this.today;
  labName = '';
  note = '';
  rows: { testCode: string; value: number | null }[] = [{ testCode: '', value: null }];

  ngOnInit(): void {
    this.clinical.labTests().subscribe({
      next: (t) => { this.tests = t; this.categories = [...new Set(t.map(x => x.category))]; },
      error: (e: Error) => this.notify(e.message, true)
    });
    this.load();
  }
  ngOnChanges(c: SimpleChanges): void { if (c['patientId'] && !c['patientId'].firstChange) this.load(); }

  private notify(m: string, err = false): void {
    this.message = m; this.isError = err;
    if (!err) setTimeout(() => { if (this.message === m) this.message = ''; }, 4000);
  }

  load(): void {
    if (!this.patientId) return;
    this.loading = true;
    this.clinical.labs(this.patientId).subscribe({
      next: (results) => { this.groups = this.group(results); this.loading = false; },
      error: (e: Error) => { this.loading = false; this.notify(e.message, true); }
    });
  }

  private group(results: LabResult[]): TestGroup[] {
    const map = new Map<string, TestGroup>();
    for (const r of results) {
      if (!map.has(r.testCode)) {
        map.set(r.testCode, { code: r.testCode, name: r.testName, category: r.category, unit: r.unit, refLow: r.refLow, refHigh: r.refHigh, results: [] });
      }
      map.get(r.testCode)!.results.push(r);
    }
    for (const g of map.values()) g.results.sort((a, b) => b.testDate.localeCompare(a.testDate));
    // Out-of-range tests first, then alphabetical
    return [...map.values()].sort((a, b) =>
      (this.flag(b.results[0]) ? 1 : 0) - (this.flag(a.results[0]) ? 1 : 0) || a.name.localeCompare(b.name));
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    if (this.showForm) { this.rows = [{ testCode: '', value: null }]; this.testDate = this.today; this.labName = ''; this.note = ''; }
  }
  toggle(code: string): void { this.expanded.has(code) ? this.expanded.delete(code) : this.expanded.add(code); }
  testsIn(cat: string): LabTest[] { return this.tests.filter(t => t.category === cat); }
  unitOf(code: string): string { return this.tests.find(t => t.code === code)?.unit ?? ''; }

  save(): void {
    const filled = this.rows.filter(r => r.testCode && r.value !== null && String(r.value) !== '');
    if (filled.length === 0) { this.notify('Choose at least one test and enter its value.', true); return; }
    this.saving = true;
    this.clinical.addLabReport(this.patientId, {
      testDate: this.testDate, labName: this.labName.trim() || undefined, note: this.note.trim() || undefined,
      appointmentId: this.appointmentId, results: filled.map(r => ({ testCode: r.testCode, value: Number(r.value) }))
    }).subscribe({
      next: (saved) => { this.saving = false; this.showForm = false; this.notify(`${saved.length} result(s) saved.`); this.load(); },
      error: (e: Error) => { this.saving = false; this.notify(e.message, true); }
    });
  }

  remove(r: LabResult): void {
    if (!confirm(`Delete the ${r.testName} result from ${r.testDate}?`)) return;
    this.clinical.deleteLab(r.id).subscribe({
      next: () => { this.notify('Result deleted.'); this.load(); },
      error: (e: Error) => this.notify(e.message, true)
    });
  }

  flag(r: LabResult) { return labFlag(r); }
  flagClass(r: LabResult): string { return labFlag(r) ? 'text-red-700' : 'text-gray-900'; }
  rangeText(g: TestGroup): string {
    if (g.refLow !== null && g.refHigh !== null) return `${g.refLow}–${g.refHigh}`;
    if (g.refHigh !== null) return `< ${g.refHigh + (Number.isInteger(g.refHigh) ? 1 : 0.1)}`.replace(/\.0+$/, '');
    if (g.refLow !== null) return `≥ ${g.refLow}`;
    return '—';
  }
  trendIcon(g: TestGroup): string {
    const [now, prev] = g.results;
    return now.value > prev.value ? 'fa-arrow-up' : now.value < prev.value ? 'fa-arrow-down' : 'fa-equals';
  }
}
