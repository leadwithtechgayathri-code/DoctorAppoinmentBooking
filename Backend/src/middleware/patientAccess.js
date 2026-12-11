/**
 * Shared rules for who may see a patient's clinical data
 * (documents, vitals, lab results, prescriptions):
 *   - PATIENT: only their own record
 *   - DOCTOR:  only patients who have had an appointment with them
 *   - ADMIN:   never (clinical data is not an administrative concern)
 */
const db = require('../config/database');

const q = (sql, params = []) => new Promise((resolve, reject) =>
  db.query(sql, params, (err, rows) => (err ? reject(err) : resolve(rows))));

// The patient record that belongs to a patient user
async function ownPatientId(userId) {
  const rows = await q('SELECT id FROM patient WHERE user_id = ?', [userId]);
  return rows.length ? rows[0].id : null;
}

// The doctor record that belongs to a doctor user
async function ownDoctorId(userId) {
  const rows = await q('SELECT id FROM doctor WHERE user_id = ?', [userId]);
  return rows.length ? rows[0].id : null;
}

// Has this doctor (by user id) ever had an appointment with this patient?
async function doctorTreatsPatient(doctorUserId, patientId) {
  const rows = await q(
    `SELECT 1 FROM appointment a JOIN doctor d ON d.id = a.doctorId
      WHERE d.user_id = ? AND a.patientId = ? LIMIT 1`, [doctorUserId, patientId]);
  return rows.length > 0;
}

// Can the logged-in user read this patient's clinical data?
async function canReadPatient(user, patientId) {
  if (!user || !patientId) return false;
  if (user.role === 'PATIENT') return (await ownPatientId(user.userId)) === patientId;
  if (user.role === 'DOCTOR') return doctorTreatsPatient(user.userId, patientId);
  return false;
}

// Route guard: refuse admins and anyone who isn't a patient or doctor
function clinicalRolesOnly(req, res, next) {
  if (req.user.role === 'ADMIN') {
    return res.status(403).json({ message: 'Admins cannot access patients\' clinical records' });
  }
  if (req.user.role !== 'PATIENT' && req.user.role !== 'DOCTOR') {
    return res.status(403).json({ message: 'Access denied' });
  }
  next();
}

module.exports = { q, ownPatientId, ownDoctorId, doctorTreatsPatient, canReadPatient, clinicalRolesOnly };
