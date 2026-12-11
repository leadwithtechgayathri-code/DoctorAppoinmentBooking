import { Component } from '@angular/core';
import { VitalsPanelComponent } from '../../../shared/clinical/vitals-panel.component';
import { LabResultsPanelComponent } from '../../../shared/clinical/lab-results-panel.component';
import { PrescriptionListComponent } from '../../../shared/clinical/prescription-list.component';

/** Patient: their prescriptions (read-only). */
@Component({
  selector: 'app-patient-prescriptions',
  standalone: true,
  imports: [PrescriptionListComponent],
  template: `
  <div class="p-4 md:p-6 max-w-5xl mx-auto space-y-4">
    <header>
      <h1 class="text-2xl font-bold text-gray-900">Prescriptions</h1>
      <p class="text-sm text-gray-600">Take medicines exactly as your doctor prescribed. Ask your doctor before stopping or changing any medicine.</p>
    </header>
    <app-prescription-list patientId="me" heading="My prescriptions"
                           emptyText="You don't have any prescriptions yet. They appear here after a doctor prescribes during a visit."></app-prescription-list>
  </div>
  `
})
export class PatientPrescriptionsComponent {}

/** Patient: vitals and lab results, with the option to log home readings. */
@Component({
  selector: 'app-patient-health-readings',
  standalone: true,
  imports: [VitalsPanelComponent, LabResultsPanelComponent],
  template: `
  <div class="p-4 md:p-6 max-w-5xl mx-auto space-y-4">
    <header>
      <h1 class="text-2xl font-bold text-gray-900">Vitals &amp; lab results</h1>
      <p class="text-sm text-gray-600">Readings taken by your doctors, plus any you add yourself (for example home BP or sugar checks).
        Your doctors can see everything here.</p>
    </header>
    <app-vitals-panel patientId="me"></app-vitals-panel>
    <app-lab-results-panel patientId="me"></app-lab-results-panel>
  </div>
  `
})
export class PatientHealthReadingsComponent {}
