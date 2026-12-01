// backend/src/routes/beneficiaries.js
// Beneficiaries module. Mounted at /api/beneficiaries in index.js.
// Permissions: everything = A,E (Coordinator has no access). No DELETE: use deactivate.
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const STATUSES = ['Active', 'Inactive'];
router.use(authenticate, authorize('Administrator', 'Data Entry'));

const COLUMNS = 'beneficiary_id, full_name, phone, city, category, need_description, registered_date, status';

// GET /api/beneficiaries?status=Active&search=karachi
router.get('/', async (req, res, next) => {
  const status = clean(req.query.status), search = clean(req.query.search);
  if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Status must be Active or Inactive.' });
  try {
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM beneficiary
        WHERE ($1::text IS NULL OR status = $1)
          AND ($2::text IS NULL OR full_name ILIKE '%' || $2 || '%' OR city ILIKE '%' || $2 || '%' OR category ILIKE '%' || $2 || '%')
        ORDER BY beneficiary_id`, [status, search]);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/beneficiaries/:id
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid beneficiary id.' });
  try {
    const { rows } = await db.query(`SELECT ${COLUMNS} FROM beneficiary WHERE beneficiary_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Beneficiary not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// POST /api/beneficiaries (registered_date defaults to today, status to Active)
router.post('/', async (req, res, next) => {
  const b = req.body || {};
  const name = clean(b.full_name);
  if (!name) return res.status(400).json({ error: 'Full name is required.' });
  try {
    const { rows } = await db.query(
      `INSERT INTO beneficiary (full_name, phone, city, category, need_description, registered_date)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE)) RETURNING ${COLUMNS}`,
      [name, clean(b.phone), clean(b.city), clean(b.category), clean(b.need_description), clean(b.registered_date)]);
    res.status(201).json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/beneficiaries/:id (status optional: use it to re-activate)
router.put('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid beneficiary id.' });
  const b = req.body || {};
  const name = clean(b.full_name), status = clean(b.status);
  if (!name) return res.status(400).json({ error: 'Full name is required.' });
  if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Status must be Active or Inactive.' });
  try {
    const { rows } = await db.query(
      `UPDATE beneficiary
          SET full_name = $1, phone = $2, city = $3, category = $4, need_description = $5,
              registered_date = COALESCE($6::date, registered_date),
              status = COALESCE($7::text, status)
        WHERE beneficiary_id = $8 RETURNING ${COLUMNS}`,
      [name, clean(b.phone), clean(b.city), clean(b.category), clean(b.need_description), clean(b.registered_date), status, id]);
    if (!rows.length) return res.status(404).json({ error: 'Beneficiary not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PATCH /api/beneficiaries/:id/deactivate -> Sausan's procedure
router.patch('/:id/deactivate', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid beneficiary id.' });
  try {
    await db.query('CALL deactivate_beneficiary($1::int)', [id]);
    res.json({ message: 'Beneficiary deactivated.' });
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
