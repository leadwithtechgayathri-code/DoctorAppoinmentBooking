const request = require('supertest');
const express = require('express');

// Logged-in user chosen per test via the X-Test-Role header
jest.mock('../src/middleware/auth', () => ({
  authenticateToken: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'PATIENT';
    req.user = { userId: role === 'DOCTOR' ? 'doc-001' : role === 'ADMIN' ? 'admin-001' : 'pat-001', role };
    next();
  }
}));
jest.mock('../src/config/database', () => ({ query: jest.fn() }));

const db = require('../src/config/database');
const clinicalRoutes = require('../src/routes/clinicalRoutes');

const app = express();
app.use(express.json());
app.use('/api/clinical', clinicalRoutes);

/**
 * Answer db.query by matching the SQL: the patient lookup for "me" returns
 * pat-001, and anything else returns an empty result unless overridden.
 */
const fakeDb = (overrides = []) => {
  db.query.mockImplementation((sql, params, cb) => {
    for (const [pattern, rows] of overrides) if (pattern.test(sql)) return cb(null, rows);
    if (/FROM patient WHERE user_id/.test(sql)) return cb(null, [{ id: 'pat-001' }]);
    return cb(null, []);
  });
};

describe('clinical records: access rules', () => {
  beforeEach(() => { jest.resetAllMocks(); fakeDb(); });

  it.each([
    ['GET', '/api/clinical/patients/pat-001/vitals'],
    ['GET', '/api/clinical/patients/pat-001/labs'],
    ['GET', '/api/clinical/patients/pat-001/prescriptions'],
    ['POST', '/api/clinical/appointments/apt-1/prescription']
  ])('admins are refused: %s %s', async (method, url) => {
    const res = await request(app)[method.toLowerCase()](url).set('X-Test-Role', 'ADMIN').send({});
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/Admins cannot/);
  });

  it('a doctor who never saw the patient cannot read vitals', async () => {
    await request(app).get('/api/clinical/patients/pat-009/vitals').set('X-Test-Role', 'DOCTOR').expect(403);
  });

  it('a patient cannot read another patient', async () => {
    await request(app).get('/api/clinical/patients/pat-009/vitals').expect(403);
  });

  it('"me" is only for patients', async () => {
    await request(app).get('/api/clinical/patients/me/vitals').set('X-Test-Role', 'DOCTOR').expect(400);
  });

  it('patients cannot write prescriptions', async () => {
    const res = await request(app).post('/api/clinical/appointments/apt-1/prescription').send({ diagnosis: 'x', items: [] });
    expect(res.status).toBe(403);
  });

  it('only the recorder can delete a reading', async () => {
    fakeDb([[/SELECT recorded_by, patient_id FROM patient_vital/, [{ recorded_by: 'doc-001', patient_id: 'pat-001' }]]]);
    const res = await request(app).delete('/api/clinical/vitals/vit-1').expect(403);   // patient deleting doctor's reading
    expect(res.body.message).toMatch(/Only the person who recorded/);
  });
});

describe('clinical records: validation', () => {
  beforeEach(() => { jest.resetAllMocks(); fakeDb(); });
  const postVitals = (body) => request(app).post('/api/clinical/patients/me/vitals').send(body);

  it('needs at least one reading', async () => {
    expect((await postVitals({})).body.message).toMatch(/at least one/);
  });
  it('needs both BP numbers, systolic above diastolic', async () => {
    expect((await postVitals({ systolicBp: 120 })).status).toBe(400);
    expect((await postVitals({ systolicBp: 80, diastolicBp: 90 })).body.message).toMatch(/higher than diastolic/);
  });
  it('rejects values outside safe ranges', async () => {
    expect((await postVitals({ pulse: 400 })).body.message).toMatch(/between 20 and 250/);
    expect((await postVitals({ spo2: 101 })).status).toBe(400);
    expect((await postVitals({ pulse: 72.5 })).body.message).toMatch(/whole number/);
  });
  it('blood sugar needs fasting / random / after-meal', async () => {
    expect((await postVitals({ bloodSugarMgDl: 140 })).body.message).toMatch(/fasting, random or after a meal/);
  });
  it('rejects readings in the future', async () => {
    expect((await postVitals({ pulse: 70, measuredAt: '2999-01-01T10:00:00Z' })).body.message).toMatch(/future/);
  });

  it('lab reports need a date and known tests, each once', async () => {
    fakeDb([[/SELECT code, name FROM lab_test/, [{ code: 'HBA1C', name: 'HbA1c' }]]]);
    const post = (body) => request(app).post('/api/clinical/patients/me/labs').send(body);
    expect((await post({ results: [{ testCode: 'HBA1C', value: 7 }] })).body.message).toMatch(/Test date is required/);
    expect((await post({ testDate: '2026-01-01', results: [{ testCode: 'MAGIC', value: 1 }] })).body.message).toMatch(/unknown test/);
    expect((await post({ testDate: '2026-01-01', results: [{ testCode: 'HBA1C', value: 7 }, { testCode: 'HBA1C', value: 8 }] })).body.message).toMatch(/listed twice/);
    expect((await post({ testDate: '2026-01-01', results: [{ testCode: 'HBA1C', value: 'abc' }] })).body.message).toMatch(/valid number/);
  });

  describe('prescriptions (doctor on their own appointment)', () => {
    beforeEach(() => fakeDb([
      [/FROM doctor WHERE user_id/, [{ id: 'doc-001' }]],
      [/SELECT id, patientId, doctorId, status FROM appointment/, [{ id: 'apt-1', patientId: 'pat-001', doctorId: 'doc-001', status: 'CONFIRMED' }]]
    ]));
    const prescribe = (body) => request(app).post('/api/clinical/appointments/apt-1/prescription').set('X-Test-Role', 'DOCTOR').send(body);
    const med = { medicineName: 'Metformin', dosageForm: 'TABLET', dose: '1 tablet', frequency: 'BD' };

    it('needs a diagnosis and at least one medicine', async () => {
      expect((await prescribe({ items: [med] })).body.message).toMatch(/Diagnosis is required/);
      expect((await prescribe({ diagnosis: 'T2DM', items: [] })).body.message).toMatch(/at least one medicine/);
    });
    it('checks each medicine', async () => {
      expect((await prescribe({ diagnosis: 'T2DM', items: [{ ...med, medicineName: '' }] })).body.message).toMatch(/name is required/);
      expect((await prescribe({ diagnosis: 'T2DM', items: [{ ...med, frequency: 'SOMETIMES' }] })).body.message).toMatch(/how often/);
      expect((await prescribe({ diagnosis: 'T2DM', items: [{ ...med, durationDays: 500 }] })).body.message).toMatch(/1-365 days/);
    });
    it("refuses another doctor's appointment", async () => {
      fakeDb([
        [/FROM doctor WHERE user_id/, [{ id: 'doc-001' }]],
        [/SELECT id, patientId, doctorId, status FROM appointment/, [{ id: 'apt-1', patientId: 'pat-001', doctorId: 'doc-002', status: 'CONFIRMED' }]]
      ]);
      expect((await prescribe({ diagnosis: 'T2DM', items: [med] })).status).toBe(403);
    });
  });
});
