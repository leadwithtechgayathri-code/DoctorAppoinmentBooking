const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/database', () => ({ query: jest.fn() }));
const db = require('../src/config/database');
const { authenticateToken } = require('../src/middleware/auth');

const SECRET = process.env.JWT_SECRET || 'your-secret-key';
const tokenFor = (claims) => jwt.sign({ userId: 'pat-001', role: 'PATIENT', ...claims }, SECRET, { expiresIn: '1h' });

// Session lookup answers "found" or "not found"
const sessionExists = (exists) =>
  db.query.mockImplementation((sql, params, cb) => cb(null, exists ? [{ '?column?': 1 }] : []));

const app = express();
app.get('/api/patient/anything', authenticateToken, (req, res) => res.json({ ok: true, user: req.user.userId }));
app.post('/api/change-password', authenticateToken, (req, res) => res.json({ ok: true }));

describe('authenticateToken middleware', () => {
  beforeEach(() => jest.resetAllMocks());

  it('rejects a request without a token (401)', async () => {
    await request(app).get('/api/patient/anything').expect(401);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('rejects an invalid token (403)', async () => {
    await request(app).get('/api/patient/anything').set('Authorization', 'Bearer not-a-token').expect(403);
  });

  it('allows a valid token with a live session', async () => {
    sessionExists(true);
    const res = await request(app).get('/api/patient/anything')
      .set('Authorization', `Bearer ${tokenFor({})}`).expect(200);
    expect(res.body).toEqual({ ok: true, user: 'pat-001' });
  });

  it('rejects a valid token whose session was ended (401 SESSION_ENDED)', async () => {
    sessionExists(false);
    const res = await request(app).get('/api/patient/anything')
      .set('Authorization', `Bearer ${tokenFor({})}`).expect(401);
    expect(res.body.code).toBe('SESSION_ENDED');
  });

  it('blocks everything except changing the password after an admin reset', async () => {
    sessionExists(true);
    const token = tokenFor({ mustChangePassword: true });

    const blocked = await request(app).get('/api/patient/anything')
      .set('Authorization', `Bearer ${token}`).expect(403);
    expect(blocked.body.code).toBe('PASSWORD_CHANGE_REQUIRED');

    await request(app).post('/api/change-password')
      .set('Authorization', `Bearer ${token}`).expect(200);
  });
});
