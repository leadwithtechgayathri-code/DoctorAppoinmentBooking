/**
 * Access control for doctor time slots.
 *   - ADMIN may manage any doctor's slots.
 *   - DOCTOR may manage only slots that belong to their own doctor profile.
 *   - Anyone else (e.g. PATIENT) is refused.
 * Must run after authenticateToken (needs req.user).
 */
const db = require('../config/database');

// Calls back with the set of doctor ids the user may manage, or null for "all" (admin).
function allowedDoctorIds(user, callback) {
  if (!user) return callback(null, new Set());
  if (user.role === 'ADMIN') return callback(null, null);
  if (user.role !== 'DOCTOR') return callback(null, new Set());
  db.query('SELECT id FROM doctor WHERE user_id = ?', [user.userId], (err, rows) => {
    if (err) return callback(err);
    callback(null, new Set(rows.map((r) => r.id)));
  });
}

function deny(res) {
  return res.status(403).json({ message: 'You can only manage your own schedule' });
}

// For POST /slots (body.doctorId) and POST /slots/bulk (body.slots[].doctorId)
function requireSlotOwnerFromBody(req, res, next) {
  const body = req.body || {};
  const ids = Array.isArray(body.slots)
    ? body.slots.map((s) => s && s.doctorId)
    : [body.doctorId];

  allowedDoctorIds(req.user, (err, allowed) => {
    if (err) return res.status(500).json({ message: 'Error checking permissions' });
    if (allowed === null) return next();
    if (ids.length === 0 || ids.some((id) => !id || !allowed.has(id))) return deny(res);
    next();
  });
}

// For PUT/DELETE /slots/:slotId and PUT /slots/:slotId/unavailable
function requireSlotOwnerFromParam(req, res, next) {
  allowedDoctorIds(req.user, (err, allowed) => {
    if (err) return res.status(500).json({ message: 'Error checking permissions' });
    if (allowed === null) return next();
    if (allowed.size === 0) return deny(res);
    db.query('SELECT doctor_id FROM doctor_slot WHERE id = ?', [req.params.slotId], (err2, rows) => {
      if (err2) return res.status(500).json({ message: 'Error checking permissions' });
      if (rows.length === 0) return res.status(404).json({ message: 'Slot not found' });
      if (!allowed.has(rows[0].doctor_id)) return deny(res);
      next();
    });
  });
}

module.exports = { requireSlotOwnerFromBody, requireSlotOwnerFromParam };
