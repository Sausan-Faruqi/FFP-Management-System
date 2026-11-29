// backend/src/routes/staff.js
// Staff management. Mounted at /api/staff in index.js. Permissions: Administrator ONLY.
// password_hash is never sent to the browser.
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const ROLES = ['Administrator', 'Coordinator', 'Data Entry'];
const SAFE = 'staff_id, full_name, role, email, phone, hire_date, username';
router.use(authenticate, authorize('Administrator'));

function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters.';
  if (Buffer.byteLength(pw) > 72) return 'Password is too long (72 bytes maximum).';
  return null;
}
function detailsProblem(name, role, username) {
  if (!name) return 'Full name is required.';
  if (!role || !ROLES.includes(role)) return 'Role must be Administrator, Coordinator or Data Entry.';
  if (!username || !/^[A-Za-z0-9_.-]{3,50}$/.test(username)) return 'Username must be 3-50 characters: letters, numbers, dot, dash or underscore.';
  return null;
}
async function adminCount() {
  const { rows } = await db.query("SELECT COUNT(*)::int AS n FROM staff WHERE role = 'Administrator'");
  return rows[0].n;
}

// GET /api/staff
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(`SELECT ${SAFE} FROM staff ORDER BY staff_id`);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/staff/:id
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid staff id.' });
  try {
    const { rows } = await db.query(`SELECT ${SAFE} FROM staff WHERE staff_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Staff member not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// POST /api/staff -> create an account; the password is stored as a bcrypt hash (cost 10)
router.post('/', async (req, res, next) => {
  const b = req.body || {};
  const name = clean(b.full_name), role = clean(b.role), username = clean(b.username);
  const problem = detailsProblem(name, role, username) || passwordProblem(b.password);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const hash = await bcrypt.hash(b.password, 10);
    const { rows } = await db.query(
      `INSERT INTO staff (full_name, role, email, phone, hire_date, username, password_hash)
       VALUES ($1, $2, $3, $4, $5::date, $6, $7) RETURNING ${SAFE}`,
      [name, role, clean(b.email), clean(b.phone), clean(b.hire_date), username, hash]);
    res.status(201).json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/staff/:id -> edit details and role (not the password)
router.put('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid staff id.' });
  const b = req.body || {};
  const name = clean(b.full_name), role = clean(b.role), username = clean(b.username);
  const problem = detailsProblem(name, role, username);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const current = await db.query('SELECT role FROM staff WHERE staff_id = $1', [id]);
    if (!current.rows.length) return res.status(404).json({ error: 'Staff member not found.' });
    if (current.rows[0].role === 'Administrator' && role !== 'Administrator') {
      if (id === req.user.staff_id) return res.status(400).json({ error: 'You cannot remove your own Administrator role.' });
      if ((await adminCount()) <= 1) return res.status(400).json({ error: 'There must always be at least one Administrator.' });
    }
    const { rows } = await db.query(
      `UPDATE staff SET full_name = $1, role = $2, email = $3, phone = $4, hire_date = $5::date, username = $6
        WHERE staff_id = $7 RETURNING ${SAFE}`,
      [name, role, clean(b.email), clean(b.phone), clean(b.hire_date), username, id]);
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PATCH /api/staff/:id/password -> set a new password
router.patch('/:id/password', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid staff id.' });
  const problem = passwordProblem((req.body || {}).password);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const hash = await bcrypt.hash(req.body.password, 10);
    const { rowCount } = await db.query('UPDATE staff SET password_hash = $1 WHERE staff_id = $2', [hash, id]);
    if (!rowCount) return res.status(404).json({ error: 'Staff member not found.' });
    res.json({ message: 'Password updated.' });
  } catch (err) { handleDbError(err, res, next); }
});

// DELETE /api/staff/:id -> not yourself, not the last Administrator, not someone with records
router.delete('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid staff id.' });
  if (id === req.user.staff_id) return res.status(400).json({ error: 'You cannot delete your own account.' });
  try {
    const current = await db.query('SELECT role FROM staff WHERE staff_id = $1', [id]);
    if (!current.rows.length) return res.status(404).json({ error: 'Staff member not found.' });
    if (current.rows[0].role === 'Administrator' && (await adminCount()) <= 1)
      return res.status(400).json({ error: 'There must always be at least one Administrator.' });
    await db.query('DELETE FROM staff WHERE staff_id = $1', [id]);
    res.json({ message: 'Staff member deleted.' });
  } catch (err) {
    if (err.code === '23503') return res.status(409).json({ error: 'This staff member leads campaigns or recorded donations, so the account cannot be deleted.' });
    handleDbError(err, res, next);
  }
});

module.exports = router;
