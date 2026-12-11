/**
 * Patient medical documents (lab reports, scans, prescriptions, ...).
 *
 * Who can do what:
 *   PATIENT - upload, list, view, download and delete their OWN documents,
 *             and see who has opened them.
 *   DOCTOR  - list, view and download documents of patients who have booked
 *             with them. Read-only.
 *   ADMIN   - no access to medical documents (by design).
 *
 * Mounted at /api/documents.
 */
const express = require('express');
const crypto = require('crypto');
const multer = require('multer');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const DOC_TYPES = ['LAB_REPORT', 'SCAN_REPORT', 'PRESCRIPTION', 'DISCHARGE_SUMMARY', 'VACCINATION', 'OTHER'];

// Check the file's real content, not just the name or the browser's claim
const SIGNATURES = [
  { mime: 'application/pdf', test: (b) => b.slice(0, 5).toString('latin1') === '%PDF-' },
  { mime: 'image/png', test: (b) => b.length > 8 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: 'image/jpeg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff }
];
const detectMime = (buffer) => (SIGNATURES.find((s) => s.test(buffer)) || {}).mime || null;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 10 }
});

// ---------- helpers ----------
const q = (sql, params = []) => new Promise((resolve, reject) =>
  db.query(sql, params, (err, rows) => (err ? reject(err) : resolve(rows))));

const noAdmins = (req, res, next) => {
  if (req.user.role === 'ADMIN') {
    return res.status(403).json({ message: 'Admins cannot access patients\' medical documents' });
  }
  if (req.user.role !== 'PATIENT' && req.user.role !== 'DOCTOR') {
    return res.status(403).json({ message: 'Access denied' });
  }
  next();
};

// The patient record that belongs to the logged-in patient user
async function ownPatientId(userId) {
  const rows = await q('SELECT id FROM patient WHERE user_id = ?', [userId]);
  return rows.length ? rows[0].id : null;
}

// Has this doctor (by user id) ever had an appointment with this patient?
async function doctorTreatsPatient(doctorUserId, patientId) {
  const rows = await q(
    `SELECT 1 FROM appointment a JOIN doctor d ON d.id = a.doctorId
      WHERE d.user_id = ? AND a.patientId = ? LIMIT 1`, [doctorUserId, patientId]);
  return rows.length > 0;
}

// Can the logged-in user read this patient's documents?
async function canRead(user, patientId) {
  if (user.role === 'PATIENT') return (await ownPatientId(user.userId)) === patientId;
  if (user.role === 'DOCTOR') return doctorTreatsPatient(user.userId, patientId);
  return false;
}

async function logAccess(doc, user, action) {
  try {
    await q(
      `INSERT INTO medical_document_access_log (document_id, patient_id, document_title, viewer_id, viewer_role, action)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [action === 'DELETE' ? null : doc.id, doc.patient_id, doc.title, user.userId, user.role, action]);
  } catch (e) {
    console.error('❌ Could not write document access log:', e.message);
  }
}

const META_COLUMNS = `d.id, d.patient_id AS patientId, d.title, d.doc_type AS docType,
  d.record_date AS recordDate, d.source, d.note, d.appointment_id AS appointmentId,
  d.file_name AS fileName, d.mime_type AS mimeType, d.size_bytes AS sizeBytes,
  d.created_at AS createdAt, u.name AS uploadedByName`;

const clean = (v, max) => (v === undefined || v === null ? null : String(v).trim().slice(0, max) || null);

router.use(authenticateToken, noAdmins);

// ---------- upload (patients only) ----------
router.post('/', (req, res) => {
  if (req.user.role !== 'PATIENT') {
    return res.status(403).json({ message: 'Only patients can upload their medical documents' });
  }
  upload.single('file')(req, res, async (uploadErr) => {
    if (uploadErr) {
      const tooBig = uploadErr.code === 'LIMIT_FILE_SIZE';
      return res.status(tooBig ? 413 : 400).json({
        message: tooBig ? 'File is too large. The maximum size is 10 MB.' : `Upload failed: ${uploadErr.message}`
      });
    }
    try {
      const file = req.file;
      const body = req.body || {};
      if (!file || !file.buffer || file.size === 0) {
        return res.status(400).json({ message: 'Please choose a file to upload' });
      }
      const mime = detectMime(file.buffer);
      if (!mime) {
        return res.status(415).json({ message: 'Only PDF, JPG and PNG files are accepted' });
      }
      const title = clean(body.title, 200);
      if (!title) return res.status(400).json({ message: 'A title is required' });
      const docType = String(body.docType || '').toUpperCase();
      if (!DOC_TYPES.includes(docType)) {
        return res.status(400).json({ message: `Document type must be one of: ${DOC_TYPES.join(', ')}` });
      }
      if (String(body.consent) !== 'true') {
        return res.status(400).json({ message: 'Please confirm you agree to share this document with your doctors' });
      }
      let recordDate = clean(body.recordDate, 10);
      if (recordDate && !/^\d{4}-\d{2}-\d{2}$/.test(recordDate)) {
        return res.status(400).json({ message: 'Record date must be YYYY-MM-DD' });
      }
      if (recordDate && recordDate > new Date().toISOString().slice(0, 10)) {
        return res.status(400).json({ message: 'Record date cannot be in the future' });
      }

      const patientId = await ownPatientId(req.user.userId);
      if (!patientId) return res.status(404).json({ message: 'Patient profile not found' });

      // An optional appointment link must be one of this patient's appointments
      const appointmentId = clean(body.appointmentId, 50);
      if (appointmentId) {
        const own = await q('SELECT 1 FROM appointment WHERE id = ? AND patientId = ?', [appointmentId, patientId]);
        if (!own.length) return res.status(400).json({ message: 'That appointment is not yours' });
      }

      const id = `doc-${crypto.randomUUID()}`;
      const fileName = clean(file.originalname, 255) || 'document';
      await q(
        `INSERT INTO medical_document (id, patient_id, uploaded_by, title, doc_type, record_date, source, note,
            appointment_id, file_name, mime_type, size_bytes, file_data, consent_given_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [id, patientId, req.user.userId, title, docType, recordDate, clean(body.source, 200), clean(body.note, 2000),
         appointmentId, fileName, mime, file.size, file.buffer]);

      await logAccess({ id, patient_id: patientId, title }, req.user, 'UPLOAD');
      const rows = await q(`SELECT ${META_COLUMNS} FROM medical_document d JOIN users u ON u.id = d.uploaded_by WHERE d.id = ?`, [id]);
      res.status(201).json(rows[0]);
    } catch (err) {
      console.error('❌ Error uploading document:', err.message);
      res.status(500).json({ message: 'Error uploading document' });
    }
  });
});

// ---------- list (metadata only, never file contents) ----------
// Patients: their own. Doctors: ?patientId=... for a patient they treat.
router.get('/', async (req, res) => {
  try {
    let patientId;
    if (req.user.role === 'PATIENT') {
      patientId = await ownPatientId(req.user.userId);
      if (!patientId) return res.json([]);
    } else {
      patientId = clean(req.query.patientId, 50);
      if (!patientId) return res.status(400).json({ message: 'patientId is required' });
      if (!(await doctorTreatsPatient(req.user.userId, patientId))) {
        return res.status(403).json({ message: 'You can only view documents of your own patients' });
      }
    }
    const rows = await q(
      `SELECT ${META_COLUMNS} FROM medical_document d JOIN users u ON u.id = d.uploaded_by
        WHERE d.patient_id = ? ORDER BY d.record_date DESC NULLS LAST, d.created_at DESC`, [patientId]);
    res.json(rows);
  } catch (err) {
    console.error('❌ Error listing documents:', err.message);
    res.status(500).json({ message: 'Error listing documents' });
  }
});

// ---------- access log for the patient ----------
router.get('/access-log', async (req, res) => {
  if (req.user.role !== 'PATIENT') {
    return res.status(403).json({ message: 'Only the patient can see who opened their documents' });
  }
  try {
    const patientId = await ownPatientId(req.user.userId);
    if (!patientId) return res.json([]);
    const rows = await q(
      `SELECT l.id, l.document_id AS documentId, l.document_title AS documentTitle, l.action,
              l.viewer_role AS viewerRole, u.name AS viewerName, l.accessed_at AS accessedAt
         FROM medical_document_access_log l JOIN users u ON u.id = l.viewer_id
        WHERE l.patient_id = ? ORDER BY l.accessed_at DESC LIMIT 200`, [patientId]);
    res.json(rows);
  } catch (err) {
    console.error('❌ Error reading access log:', err.message);
    res.status(500).json({ message: 'Error reading access log' });
  }
});

// ---------- view / download a file ----------
router.get('/:id/file', async (req, res) => {
  try {
    const rows = await q('SELECT id, patient_id, title, file_name, mime_type, size_bytes, file_data FROM medical_document WHERE id = ?', [req.params.id]);
    // Same answer for "doesn't exist" and "not yours", so ids can't be probed
    if (!rows.length || !(await canRead(req.user, rows[0].patient_id))) {
      return res.status(404).json({ message: 'Document not found' });
    }
    const doc = rows[0];
    const download = req.query.download === '1';
    await logAccess(doc, req.user, download ? 'DOWNLOAD' : 'VIEW');

    const safeName = doc.file_name.replace(/[^\w.\- ]+/g, '_');
    res.set({
      'Content-Type': doc.mime_type,
      'Content-Length': doc.size_bytes,
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${safeName}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store'
    });
    res.send(doc.file_data);
  } catch (err) {
    console.error('❌ Error sending document:', err.message);
    res.status(500).json({ message: 'Error opening document' });
  }
});

// ---------- delete (the patient who owns it only) ----------
router.delete('/:id', async (req, res) => {
  if (req.user.role !== 'PATIENT') {
    return res.status(403).json({ message: 'Only the patient can delete their documents' });
  }
  try {
    const patientId = await ownPatientId(req.user.userId);
    const rows = await q('SELECT id, patient_id, title FROM medical_document WHERE id = ?', [req.params.id]);
    if (!rows.length || rows[0].patient_id !== patientId) {
      return res.status(404).json({ message: 'Document not found' });
    }
    await logAccess(rows[0], req.user, 'DELETE');
    await q('DELETE FROM medical_document WHERE id = ?', [req.params.id]);
    res.json({ message: 'Document deleted' });
  } catch (err) {
    console.error('❌ Error deleting document:', err.message);
    res.status(500).json({ message: 'Error deleting document' });
  }
});

module.exports = router;
module.exports._detectMime = detectMime; // for unit tests
