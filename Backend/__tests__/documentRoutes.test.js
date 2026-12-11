const request = require('supertest');
const express = require('express');

// Logged-in user is chosen per test via the X-Test-Role header
jest.mock('../src/middleware/auth', () => ({
  authenticateToken: (req, res, next) => {
    const role = req.headers['x-test-role'] || 'PATIENT';
    req.user = { userId: role === 'DOCTOR' ? 'doc-001' : role === 'ADMIN' ? 'admin-001' : 'pat-001', role };
    next();
  }
}));
jest.mock('../src/config/database', () => ({ query: jest.fn() }));

const db = require('../src/config/database');
const documentRoutes = require('../src/routes/documentRoutes');
const detectMime = documentRoutes._detectMime;

const app = express();
app.use('/api/documents', documentRoutes);

const PDF = Buffer.from('%PDF-1.4\n%%EOF\n');
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);

describe('detectMime (checks real file content)', () => {
  it('recognises PDF, PNG and JPEG', () => {
    expect(detectMime(PDF)).toBe('application/pdf');
    expect(detectMime(PNG)).toBe('image/png');
    expect(detectMime(JPG)).toBe('image/jpeg');
  });
  it('rejects anything else, whatever its name', () => {
    expect(detectMime(Buffer.from('MZ\x90\x00 windows program'))).toBeNull();
    expect(detectMime(Buffer.from('<html><script>alert(1)</script>'))).toBeNull();
    expect(detectMime(Buffer.alloc(0))).toBeNull();
  });
});

describe('document access rules', () => {
  beforeEach(() => jest.resetAllMocks());

  it('admins cannot list documents', async () => {
    const res = await request(app).get('/api/documents?patientId=pat-001').set('X-Test-Role', 'ADMIN').expect(403);
    expect(res.body.message).toMatch(/Admins cannot/);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('admins cannot open a file', async () => {
    await request(app).get('/api/documents/doc-1/file').set('X-Test-Role', 'ADMIN').expect(403);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('doctors cannot upload', async () => {
    await request(app).post('/api/documents').set('X-Test-Role', 'DOCTOR')
      .attach('file', PDF, 'a.pdf').field('title', 'x').field('docType', 'OTHER').field('consent', 'true')
      .expect(403);
  });

  it('doctors cannot delete', async () => {
    await request(app).delete('/api/documents/doc-1').set('X-Test-Role', 'DOCTOR').expect(403);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('a doctor must name a patient to list documents', async () => {
    await request(app).get('/api/documents').set('X-Test-Role', 'DOCTOR').expect(400);
  });

  it('a doctor who has never seen the patient is refused', async () => {
    db.query.mockImplementation((sql, params, cb) => cb(null, [])); // no appointment found
    await request(app).get('/api/documents?patientId=pat-009').set('X-Test-Role', 'DOCTOR').expect(403);
  });

  it('uploads need consent', async () => {
    const res = await request(app).post('/api/documents')
      .attach('file', PDF, 'a.pdf').field('title', 'x').field('docType', 'OTHER').field('consent', 'false')
      .expect(400);
    expect(res.body.message).toMatch(/agree/);
  });

  it('a program renamed to .pdf is rejected', async () => {
    await request(app).post('/api/documents')
      .attach('file', Buffer.from('MZ\x90\x00 not a pdf'), { filename: 'report.pdf', contentType: 'application/pdf' })
      .field('title', 'x').field('docType', 'OTHER').field('consent', 'true')
      .expect(415);
  });

  it('only the patient can read the access log', async () => {
    await request(app).get('/api/documents/access-log').set('X-Test-Role', 'DOCTOR').expect(403);
  });
});
