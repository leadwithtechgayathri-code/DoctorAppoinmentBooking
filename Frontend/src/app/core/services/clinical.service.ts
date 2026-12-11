import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, OperatorFunction, throwError } from 'rxjs';
import { catchError, shareReplay } from 'rxjs/operators';
import { AuthService } from './auth.service';

// ---------- types ----------
export type RecordSource = 'DOCTOR' | 'PATIENT';
export type SugarContext = 'FASTING' | 'RANDOM' | 'POST_MEAL';

export interface Vital {
  id: string;
  patientId: string;
  appointmentId: string | null;
  source: RecordSource;
  measuredAt: string;
  systolicBp: number | null;
  diastolicBp: number | null;
  pulse: number | null;
  temperatureC: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  weightKg: number | null;
  heightCm: number | null;
  bloodSugarMgDl: number | null;
  sugarContext: SugarContext | null;
  note: string | null;
  recordedBy: string;
  recordedByName: string;
}

export type NewVital = Partial<Pick<Vital,
  'systolicBp' | 'diastolicBp' | 'pulse' | 'temperatureC' | 'spo2' | 'respiratoryRate' |
  'weightKg' | 'heightCm' | 'bloodSugarMgDl' | 'sugarContext' | 'note' | 'appointmentId'>> & { measuredAt?: string };

export interface LabTest {
  code: string;
  name: string;
  category: string;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
}

export interface LabResult {
  id: string;
  patientId: string;
  testCode: string;
  testName: string;
  category: string;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  value: number;
  testDate: string;
  labName: string | null;
  appointmentId: string | null;
  documentId: string | null;
  source: RecordSource;
  note: string | null;
  recordedBy: string;
  recordedByName: string;
}

export interface NewLabReport {
  testDate: string;
  labName?: string;
  appointmentId?: string;
  documentId?: string;
  note?: string;
  results: { testCode: string; value: number }[];
}

export type DosageForm = 'TABLET' | 'CAPSULE' | 'SYRUP' | 'INJECTION' | 'DROPS' | 'CREAM' | 'INHALER' | 'OTHER';
export type Frequency = 'OD' | 'BD' | 'TDS' | 'QID' | 'HS' | 'SOS' | 'WEEKLY' | 'STAT';
export type Timing = 'BEFORE_FOOD' | 'AFTER_FOOD' | 'WITH_FOOD' | 'ANY';

export interface PrescriptionItem {
  position?: number;
  medicineName: string;
  strength: string | null;
  dosageForm: DosageForm;
  dose: string;
  frequency: Frequency;
  timing: Timing;
  durationDays: number | null;
  instructions: string | null;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  doctorDepartment: string;
  diagnosis: string;
  advice: string | null;
  followUpDate: string | null;
  status: 'ACTIVE' | 'CANCELLED';
  cancelledReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  appointmentDate: string | null;
  appointmentTime: string | null;
  items: PrescriptionItem[];
}

export interface NewPrescription {
  diagnosis: string;
  advice?: string;
  followUpDate?: string;
  items: PrescriptionItem[];
}

// ---------- labels shown to users ----------
export const FREQUENCY_LABELS: Record<Frequency, string> = {
  OD: 'Once a day', BD: 'Twice a day', TDS: 'Three times a day', QID: 'Four times a day',
  HS: 'At bedtime', SOS: 'Only when needed', WEEKLY: 'Once a week', STAT: 'Once, immediately'
};
export const TIMING_LABELS: Record<Timing, string> = {
  BEFORE_FOOD: 'Before food', AFTER_FOOD: 'After food', WITH_FOOD: 'With food', ANY: 'Any time'
};
export const DOSAGE_FORM_LABELS: Record<DosageForm, string> = {
  TABLET: 'Tablet', CAPSULE: 'Capsule', SYRUP: 'Syrup', INJECTION: 'Injection',
  DROPS: 'Drops', CREAM: 'Cream / ointment', INHALER: 'Inhaler', OTHER: 'Other'
};
export const SUGAR_CONTEXT_LABELS: Record<SugarContext, string> = {
  FASTING: 'Fasting', RANDOM: 'Random', POST_MEAL: 'After meal'
};

/** Is a lab value outside the catalog's reference range? */
export function labFlag(r: Pick<LabResult, 'value' | 'refLow' | 'refHigh'>): 'LOW' | 'HIGH' | null {
  if (r.refLow !== null && r.value < r.refLow) return 'LOW';
  if (r.refHigh !== null && r.value > r.refHigh) return 'HIGH';
  return null;
}

/** Vitals, lab results and prescriptions. Pass 'me' as patientId for the logged-in patient. */
@Injectable({ providedIn: 'root' })
export class ClinicalService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private readonly api = 'http://localhost:3000/api/clinical';
  private labTests$?: Observable<LabTest[]>;

  private headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.getAuthToken() || ''}` });
  }
  private fail<T>(fallback: string): OperatorFunction<T, T> {
    return catchError<T, Observable<never>>((e: any) => throwError(() => new Error(e?.error?.message || fallback)));
  }
  private p(patientId: string): string { return encodeURIComponent(patientId); }

  labTests(): Observable<LabTest[]> {
    // The catalog doesn't change while the app is open
    this.labTests$ ??= this.http.get<LabTest[]>(`${this.api}/lab-tests`, { headers: this.headers() })
      .pipe(this.fail<LabTest[]>('Could not load lab tests'), shareReplay(1));
    return this.labTests$;
  }

  vitals(patientId: string): Observable<Vital[]> {
    return this.http.get<Vital[]>(`${this.api}/patients/${this.p(patientId)}/vitals`, { headers: this.headers() })
      .pipe(this.fail('Could not load vitals'));
  }
  addVital(patientId: string, v: NewVital): Observable<Vital> {
    return this.http.post<Vital>(`${this.api}/patients/${this.p(patientId)}/vitals`, v, { headers: this.headers() })
      .pipe(this.fail('Could not save the reading'));
  }
  deleteVital(id: string): Observable<unknown> {
    return this.http.delete(`${this.api}/vitals/${encodeURIComponent(id)}`, { headers: this.headers() })
      .pipe(this.fail('Could not delete the reading'));
  }

  labs(patientId: string, testCode?: string): Observable<LabResult[]> {
    const params = testCode ? new HttpParams().set('test', testCode) : undefined;
    return this.http.get<LabResult[]>(`${this.api}/patients/${this.p(patientId)}/labs`, { headers: this.headers(), params })
      .pipe(this.fail('Could not load lab results'));
  }
  addLabReport(patientId: string, report: NewLabReport): Observable<LabResult[]> {
    return this.http.post<LabResult[]>(`${this.api}/patients/${this.p(patientId)}/labs`, report, { headers: this.headers() })
      .pipe(this.fail('Could not save the lab results'));
  }
  deleteLab(id: string): Observable<unknown> {
    return this.http.delete(`${this.api}/labs/${encodeURIComponent(id)}`, { headers: this.headers() })
      .pipe(this.fail('Could not delete the result'));
  }

  prescriptions(patientId: string): Observable<Prescription[]> {
    return this.http.get<Prescription[]>(`${this.api}/patients/${this.p(patientId)}/prescriptions`, { headers: this.headers() })
      .pipe(this.fail('Could not load prescriptions'));
  }
  appointmentPrescriptions(appointmentId: string): Observable<Prescription[]> {
    return this.http.get<Prescription[]>(`${this.api}/appointments/${encodeURIComponent(appointmentId)}/prescription`, { headers: this.headers() })
      .pipe(this.fail('Could not load the prescription'));
  }
  prescribe(appointmentId: string, rx: NewPrescription): Observable<Prescription> {
    return this.http.post<Prescription>(`${this.api}/appointments/${encodeURIComponent(appointmentId)}/prescription`, rx, { headers: this.headers() })
      .pipe(this.fail('Could not save the prescription'));
  }
  cancelPrescription(id: string, reason: string): Observable<Prescription> {
    return this.http.put<Prescription>(`${this.api}/prescriptions/${encodeURIComponent(id)}/cancel`, { reason }, { headers: this.headers() })
      .pipe(this.fail('Could not cancel the prescription'));
  }
}
