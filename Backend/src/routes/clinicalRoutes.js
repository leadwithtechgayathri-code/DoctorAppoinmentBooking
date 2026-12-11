/**
 * Clinical records: vitals, lab results and prescriptions.  Mounted at /api/clinical.
 *
 *   Vitals / lab results
 *     - DOCTOR:  record for patients they treat (optionally linked to their appointment)
 *     - PATIENT: record their own home readings / report values ("self-reported")
 *     - Each entry can be deleted only by the person who recorded it
 *   Prescriptions
 *     - DOCTOR:  write one for their own appointment; cancel (never delete) their own
 *     - PATIENT: read their own
 *   ADMIN: no access to any of it.
 *
 * Use "me" as :patientId for the logged-in patient's own record.
 */
const express = require('express');
const crypto = require('crypto');
const { authenticateToken } = require('../middleware/auth');
const { q, ownPatientId, ownDoctorId, doctorTreatsPatient, canReadPatient, clinicalRolesOnly } = require('../middleware/patientAccess');

const router = express.Router();

// ---------- reference values (mirror the database CHECK constraints) ----------
const VITAL_FIELDS = {
  systolicBp:      { column: 'systolic_bp',       min: 50,  max: 260, int: true, label: 'Systolic BP' },
  diastolicBp:     { column: 'diastolic_bp',      min: 30,  max: 160, int: true, label: 'Diastolic BP' },
  pulse:           { column: 'pulse',             min: 20,  max: 250, int: true, label: 'Pulse' },
  temperatureC:    { column: 'temperature_c',     min: 30,  max: 45,  int: false, label: 'Temperature' },
  spo2:            { column: 'spo2',              min: 50,  max: 100, int: true, label: 'SpO2' },
  respiratoryRate: { column: 'respiratory_rate',  min: 5,   max: 80,  int: true, label: 'Respiratory rate' },
  weightKg:        { column: 'weight_kg',         min: 0.5, max: 400, int: false, label: 'Weight' },
  heightCm:        { column: 'height_cm',         min: 30,  max: 250, int: false, label: 'Height' },
  bloodSugarMgDl:  { column: 'blood_sugar_mg_dl', min: 20,  max: 800, int: true, label: 'Blood sugar' }
};
const SUGAR_CONTEXTS = ['FASTING', 'RANDOM', 'POST_MEAL'];
const DOSAGE_FORMS = ['TABLET', 'CAPSULE', 'SYRUP', 'INJECTION', 'DROPS', 'CREAM', 'INHALER', 'OTHER'];
const FREQUENCIES = ['OD', 'BD', 'TDS', 'QID', 'HS', 'SOS', 'WEEKLY', 'STAT'];
const TIMINGS = ['BEFORE_FOOD', 'AFTER_FOOD', 'WITH_FOOD', 'ANY'];
const MAX_ITEMS = 20;

class BadRequest extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const text = (v, max) => (v === undefined || v === null ? null : String(v).trim().slice(0, max) || null);
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function parseDateOnly(v, label) {
  if (!v) return null;
  const s = String(v).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s))) throw new BadRequest(`${label} must be a date (YYYY-MM-DD)`);
  return s;
}

const send = (res, err, fallback) => {
  if (err instanceof BadRequest) return res.status(err.status).json({ message: err.message });
  console.error(`❌ ${fallback}:`, err.message);
  return res.status(500).json({ message: fallback });
};

// ---------- the lab test catalog (not patient data) ----------
router.get('/lab-tests', authenticateToken, async (req, res) => {
  try {
    const rows = await q(`SELECT code, name, category, unit, ref_low AS refLow, ref_high AS refHigh
                            FROM lab_test ORDER BY display_order`);
    res.json(rows);
  } catch (err) { send(res, err, 'Error loading lab tests'); }
});

router.use(authenticateToken, clinicalRolesOnly);

/** Resolve :patientId ("me" allowed for patients) and check read access. */
async function resolvePatient(req) {
  let patientId = req.params.patientId;
  if (patientId === 'me') {
    if (req.user.role !== 'PATIENT') throw new BadRequest('"me" is only for patients');
    patientId = await ownPatientId(req.user.userId);
    if (!patientId) throw new BadRequest('Patient profile not found', 404);
    return patientId;
  }
  if (!(await canReadPatient(req.user, patientId))) {
    throw new BadRequest(req.user.role === 'DOCTOR'
      ? 'You can only access records of your own patients' : 'Access denied', 403);
  }
  return patientId;
}

/** An appointment id sent with a record must be this patient's (and, for doctors, their own). */
async function checkAppointmentLink(req, patientId, appointmentId) {
  if (!appointmentId) return null;
  const rows = await q(
    `SELECT a.id, d.user_id AS doctorUserId FROM appointment a JOIN doctor d ON d.id = a.doctorId
      WHERE a.id = ? AND a.patientId = ?`, [appointmentId, patientId]);
  if (!rows.length) throw new BadRequest('That appointment does not belong to this patient');
  if (req.user.role === 'DOCTOR' && rows[0].doctorUserId !== req.user.userId) {
    throw new BadRequest('You can only link your own appointments');
  }
  return appointmentId;
}

// =====================================================================
// VITALS
// =====================================================================
const VITAL_SELECT = `
  SELECT v.id, v.patient_id AS patientId, v.appointment_id AS appointmentId, v.source,
         v.measured_at AS measuredAt, v.systolic_bp AS systolicBp, v.diastolic_bp AS diastolicBp,
         v.pulse, v.temperature_c AS temperatureC, v.spo2, v.respiratory_rate AS respiratoryRate,
         v.weight_kg AS weightKg, v.height_cm AS heightCm, v.blood_sugar_mg_dl AS bloodSugarMgDl,
         v.sugar_context AS sugarContext, v.note, v.recorded_by AS recordedBy, u.name AS recordedByName,
         v.created_at AS createdAt
    FROM patient_vital v JOIN users u ON u.id = v.recorded_by`;

router.get('/patients/:patientId/vitals', async (req, res) => {
  try {
    const patientId = await resolvePatient(req);
    res.json(await q(`${VITAL_SELECT} WHERE v.patient_id = ? ORDER BY v.measured_at DESC LIMIT 500`, [patientId]));
  } catch (err) { send(res, err, 'Error loading vitals'); }
});

router.post('/patients/:patientId/vitals', express.json(), async (req, res) => {
  try {
    const patientId = await resolvePatient(req);
    const b = req.body || {};
    const values = {};
    for (const [key, f] of Object.entries(VITAL_FIELDS)) {
      if (b[key] === undefined || b[key] === null || b[key] === '') continue;
      const n = Number(b[key]);
      if (!Number.isFinite(n) || (f.int && !Number.isInteger(n))) throw new BadRequest(`${f.label} must be a ${f.int ? 'whole ' : ''}number`);
      if (n < f.min || n > f.max) throw new BadRequest(`${f.label} must be between ${f.min} and ${f.max}`);
      values[f.column] = n;
    }
    if (Object.keys(values).length === 0) throw new BadRequest('Enter at least one reading');
    if ((values.systolic_bp === undefined) !== (values.diastolic_bp === undefined)) throw new BadRequest('Enter both systolic and diastolic blood pressure');
    if (values.systolic_bp !== undefined && values.systolic_bp <= values.diastolic_bp) throw new BadRequest('Systolic BP must be higher than diastolic BP');
    let sugarContext = null;
    if (values.blood_sugar_mg_dl !== undefined) {
      sugarContext = String(b.sugarContext || '').toUpperCase();
      if (!SUGAR_CONTEXTS.includes(sugarContext)) throw new BadRequest('Say whether the blood sugar was fasting, random or after a meal');
    }

    const measuredAt = b.measuredAt ? new Date(b.measuredAt) : new Date();
    if (isNaN(measuredAt.getTime())) throw new BadRequest('Measured at must be a valid date and time');
    if (measuredAt.getTime() > Date.now() + 5 * 60 * 1000) throw new BadRequest('Measured at cannot be in the future');

    const appointmentId = await checkAppointmentLink(req, patientId, text(b.appointmentId, 50));
    const id = `vit-${crypto.randomUUID()}`;
    const cols = Object.keys(values);
    await q(
      `INSERT INTO patient_vital (id, patient_id, appointment_id, recorded_by, source, measured_at, sugar_context, note${cols.map(c => ', ' + c).join('')})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?${cols.map(() => ', ?').join('')})`,
      [id, patientId, appointmentId, req.user.userId, req.user.role === 'DOCTOR' ? 'DOCTOR' : 'PATIENT',
       measuredAt, sugarContext, text(b.note, 500), ...cols.map(c => values[c])]);
    const rows = await q(`${VITAL_SELECT} WHERE v.id = ?`, [id]);
    res.status(201).json(rows[0]);
  } catch (err) { send(res, err, 'Error saving vitals'); }
});

router.delete('/vitals/:id', async (req, res) => {
  try {
    const rows = await q('SELECT recorded_by, patient_id FROM patient_vital WHERE id = ?', [req.params.id]);
    if (!rows.length || !(await canReadPatient(req.user, rows[0].patient_id))) throw new BadRequest('Reading not found', 404);
    if (rows[0].recorded_by !== req.user.userId) throw new BadRequest('Only the person who recorded this reading can delete it', 403);
    await q('DELETE FROM patient_vital WHERE id = ?', [req.params.id]);
    res.json({ message: 'Reading deleted' });
  } catch (err) { send(res, err, 'Error deleting reading'); }
});

// =====================================================================
// LAB RESULTS
// =====================================================================
const LAB_SELECT = `
  SELECT r.id, r.patient_id AS patientId, r.test_code AS testCode, t.name AS testName, t.category,
         t.unit, t.ref_low AS refLow, t.ref_high AS refHigh, r.value, r.test_date AS testDate,
         r.lab_name AS labName, r.appointment_id AS appointmentId, r.document_id AS documentId,
         r.source, r.note, r.recorded_by AS recordedBy, u.name AS recordedByName, r.created_at AS createdAt
    FROM lab_result r JOIN lab_test t ON t.code = r.test_code JOIN users u ON u.id = r.recorded_by`;

router.get('/patients/:patientId/labs', async (req, res) => {
  try {
    const patientId = await resolvePatient(req);
    const params = [patientId];
    let filter = '';
    if (req.query.test) { filter = ' AND r.test_code = ?'; params.push(String(req.query.test).toUpperCase()); }
    res.json(await q(`${LAB_SELECT} WHERE r.patient_id = ?${filter} ORDER BY r.test_date DESC, t.display_order LIMIT 1000`, params));
  } catch (err) { send(res, err, 'Error loading lab results'); }
});

// One report = several values: { testDate, labName?, appointmentId?, documentId?, note?, results: [{ testCode, value }] }
router.post('/patients/:patientId/labs', express.json(), async (req, res) => {
  try {
    const patientId = await resolvePatient(req);
    const b = req.body || {};
    const results = Array.isArray(b.results) ? b.results : [];
    if (results.length === 0) throw new BadRequest('Enter at least one test result');
    if (results.length > 40) throw new BadRequest('Too many results in one report (max 40)');

    const testDate = parseDateOnly(b.testDate, 'Test date');
    if (!testDate) throw new BadRequest('Test date is required');
    if (testDate > todayLocal()) throw new BadRequest('Test date cannot be in the future');

    const catalog = new Map((await q('SELECT code, name FROM lab_test')).map(t => [t.code, t.name]));
    const seen = new Set();
    const clean = results.map((r, i) => {
      const code = String((r && r.testCode) || '').toUpperCase();
      if (!catalog.has(code)) throw new BadRequest(`Result ${i + 1}: unknown test "${r && r.testCode}"`);
      if (seen.has(code)) throw new BadRequest(`${catalog.get(code)} is listed twice`);
      seen.add(code);
      const value = Number(r.value);
      if (r.value === '' || r.value === null || !Number.isFinite(value) || value < 0 || value > 99999999) {
        throw new BadRequest(`${catalog.get(code)}: enter a valid number`);
      }
      return { code, value: Math.round(value * 100) / 100 };
    });

    const appointmentId = await checkAppointmentLink(req, patientId, text(b.appointmentId, 50));
    const documentId = text(b.documentId, 50);
    if (documentId) {
      const doc = await q('SELECT 1 FROM medical_document WHERE id = ? AND patient_id = ?', [documentId, patientId]);
      if (!doc.length) throw new BadRequest('That document does not belong to this patient');
    }

    const source = req.user.role === 'DOCTOR' ? 'DOCTOR' : 'PATIENT';
    const rows = clean.map(r => ({
      id: `lab-${crypto.randomUUID()}`, test_code: r.code, value: r.value
    }));
    // One statement for the whole report, so it's saved completely or not at all
    await q(
      `INSERT INTO lab_result (id, patient_id, test_code, value, test_date, lab_name, appointment_id, document_id, recorded_by, source, note)
       SELECT x.id, ?, x.test_code, x.value, ?, ?, ?, ?, ?, ?, ?
         FROM json_to_recordset(?::json) AS x(id text, test_code text, value numeric)`,
      [patientId, testDate, text(b.labName, 200), appointmentId, documentId, req.user.userId, source, text(b.note, 500),
       JSON.stringify(rows)]);
    const saved = await q(`${LAB_SELECT} WHERE r.id IN (?) ORDER BY t.display_order`, [rows.map(r => r.id)]);
    res.status(201).json(saved);
  } catch (err) { send(res, err, 'Error saving lab results'); }
});

router.delete('/labs/:id', async (req, res) => {
  try {
    const rows = await q('SELECT recorded_by, patient_id FROM lab_result WHERE id = ?', [req.params.id]);
    if (!rows.length || !(await canReadPatient(req.user, rows[0].patient_id))) throw new BadRequest('Result not found', 404);
    if (rows[0].recorded_by !== req.user.userId) throw new BadRequest('Only the person who recorded this result can delete it', 403);
    await q('DELETE FROM lab_result WHERE id = ?', [req.params.id]);
    res.json({ message: 'Result deleted' });
  } catch (err) { send(res, err, 'Error deleting result'); }
});

// =====================================================================
// PRESCRIPTIONS
// =====================================================================
async function loadPrescriptions(where, params) {
  const rx = await q(
    `SELECT p.id, p.appointment_id AS appointmentId, p.patient_id AS patientId, p.doctor_id AS doctorId,
            d.full_name AS doctorName, d.department AS doctorDepartment, p.diagnosis, p.advice,
            p.follow_up_date AS followUpDate, p.status, p.cancelled_reason AS cancelledReason,
            p.cancelled_at AS cancelledAt, p.created_at AS createdAt,
            a.appointmentDate, a.appointmentTime
       FROM prescription p JOIN doctor d ON d.id = p.doctor_id LEFT JOIN appointment a ON a.id = p.appointment_id
      WHERE ${where} ORDER BY p.created_at DESC`, params);
  if (!rx.length) return [];
  const items = await q(
    `SELECT prescription_id AS prescriptionId, position, medicine_name AS medicineName, strength,
            dosage_form AS dosageForm, dose, frequency, timing, duration_days AS durationDays, instructions
       FROM prescription_item WHERE prescription_id IN (?) ORDER BY position`, [rx.map(r => r.id)]);
  return rx.map(r => ({ ...r, items: items.filter(i => i.prescriptionId === r.id).map(({ prescriptionId, ...i }) => i) }));
}

router.get('/patients/:patientId/prescriptions', async (req, res) => {
  try {
    const patientId = await resolvePatient(req);
    res.json(await loadPrescriptions('p.patient_id = ?', [patientId]));
  } catch (err) { send(res, err, 'Error loading prescriptions'); }
});

router.get('/appointments/:appointmentId/prescription', async (req, res) => {
  try {
    const appt = await q('SELECT patientId FROM appointment WHERE id = ?', [req.params.appointmentId]);
    if (!appt.length || !(await canReadPatient(req.user, appt[0].patientId))) throw new BadRequest('Appointment not found', 404);
    const list = await loadPrescriptions('p.appointment_id = ?', [req.params.appointmentId]);
    res.json(list);
  } catch (err) { send(res, err, 'Error loading prescription'); }
});

// { diagnosis, advice?, followUpDate?, items: [{ medicineName, strength?, dosageForm, dose, frequency, timing?, durationDays?, instructions? }] }
router.post('/appointments/:appointmentId/prescription', express.json(), async (req, res) => {
  try {
    if (req.user.role !== 'DOCTOR') throw new BadRequest('Only doctors can write prescriptions', 403);
    const doctorId = await ownDoctorId(req.user.userId);
    const appt = await q('SELECT id, patientId, doctorId, status FROM appointment WHERE id = ?', [req.params.appointmentId]);
    if (!appt.length) throw new BadRequest('Appointment not found', 404);
    const a = appt[0];
    if (!doctorId || a.doctorId !== doctorId) throw new BadRequest('You can only prescribe for your own appointments', 403);
    if (a.status === 'CANCELLED') throw new BadRequest('This appointment was cancelled');

    const b = req.body || {};
    const diagnosis = text(b.diagnosis, 500);
    if (!diagnosis) throw new BadRequest('Diagnosis is required');
    const followUpDate = parseDateOnly(b.followUpDate, 'Follow-up date');
    if (followUpDate && followUpDate < todayLocal()) throw new BadRequest('Follow-up date cannot be in the past');

    const items = Array.isArray(b.items) ? b.items : [];
    if (items.length === 0) throw new BadRequest('Add at least one medicine');
    if (items.length > MAX_ITEMS) throw new BadRequest(`At most ${MAX_ITEMS} medicines per prescription`);
    const clean = items.map((it, i) => {
      const n = i + 1;
      const medicineName = text(it && it.medicineName, 120);
      if (!medicineName) throw new BadRequest(`Medicine ${n}: name is required`);
      const dosageForm = String(it.dosageForm || '').toUpperCase();
      if (!DOSAGE_FORMS.includes(dosageForm)) throw new BadRequest(`${medicineName}: choose a form (tablet, syrup...)`);
      const dose = text(it.dose, 50);
      if (!dose) throw new BadRequest(`${medicineName}: dose is required (e.g. 1 tablet)`);
      const frequency = String(it.frequency || '').toUpperCase();
      if (!FREQUENCIES.includes(frequency)) throw new BadRequest(`${medicineName}: choose how often to take it`);
      const timing = String(it.timing || 'ANY').toUpperCase();
      if (!TIMINGS.includes(timing)) throw new BadRequest(`${medicineName}: invalid timing`);
      let durationDays = null;
      if (it.durationDays !== undefined && it.durationDays !== null && it.durationDays !== '') {
        durationDays = Number(it.durationDays);
        if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) throw new BadRequest(`${medicineName}: duration must be 1-365 days (leave empty for ongoing)`);
      }
      return { position: n, medicine_name: medicineName, strength: text(it.strength, 50), dosage_form: dosageForm,
               dose, frequency, timing, duration_days: durationDays, instructions: text(it.instructions, 300) };
    });

    const id = `rx-${crypto.randomUUID()}`;
    try {
      // Prescription + all its medicines in one statement: saved completely or not at all
      await q(
        `WITH rx AS (
           INSERT INTO prescription (id, appointment_id, patient_id, doctor_id, diagnosis, advice, follow_up_date)
           VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id
         )
         INSERT INTO prescription_item (prescription_id, position, medicine_name, strength, dosage_form, dose, frequency, timing, duration_days, instructions)
         SELECT rx.id, x.position, x.medicine_name, x.strength, x.dosage_form, x.dose, x.frequency, x.timing, x.duration_days, x.instructions
           FROM rx, json_to_recordset(?::json) AS x(position int, medicine_name text, strength text, dosage_form text,
                dose text, frequency text, timing text, duration_days int, instructions text)`,
        [id, a.id, a.patientId, doctorId, diagnosis, text(b.advice, 2000), followUpDate, JSON.stringify(clean)]);
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') throw new BadRequest('This appointment already has an active prescription. Cancel it first to write a new one.', 409);
      throw e;
    }
    const saved = await loadPrescriptions('p.id = ?', [id]);
    res.status(201).json(saved[0]);
  } catch (err) { send(res, err, 'Error saving prescription'); }
});

router.put('/prescriptions/:id/cancel', express.json(), async (req, res) => {
  try {
    if (req.user.role !== 'DOCTOR') throw new BadRequest('Only the prescribing doctor can cancel a prescription', 403);
    const doctorId = await ownDoctorId(req.user.userId);
    const rows = await q('SELECT doctor_id, patient_id, status FROM prescription WHERE id = ?', [req.params.id]);
    if (!rows.length || !(await doctorTreatsPatient(req.user.userId, rows[0].patient_id))) throw new BadRequest('Prescription not found', 404);
    if (rows[0].doctor_id !== doctorId) throw new BadRequest('Only the prescribing doctor can cancel it', 403);
    if (rows[0].status === 'CANCELLED') throw new BadRequest('Already cancelled');
    const reason = text((req.body || {}).reason, 300);
    if (!reason) throw new BadRequest('Please give a reason for cancelling');
    await q(`UPDATE prescription SET status = 'CANCELLED', cancelled_reason = ?, cancelled_at = NOW() WHERE id = ?`, [reason, req.params.id]);
    res.json((await loadPrescriptions('p.id = ?', [req.params.id]))[0]);
  } catch (err) { send(res, err, 'Error cancelling prescription'); }
});

module.exports = router;
module.exports._VITAL_FIELDS = VITAL_FIELDS; // for unit tests
