// backend/src/routes/volunteers.js
// Volunteers module. Mounted at /api/volunteers in index.js.
// Permissions: view = A,C,E | create/edit/deactivate = A,E
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const VIEW = authorize('Administrator', 'Coordinator', 'Data Entry');
const MANAGE = authorize('Administrator', 'Data Entry');
const STATUSES = ['Active', 'Inactive'];

router.use(authenticate); // every route below needs a valid login token

// GET /api/volunteers?status=Active&search=ali  -> list (both filters optional)
router.get('/', VIEW, async (req, res, next) => {
  const status = clean(req.query.status);
  const search = clean(req.query.search);
  if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Status must be Active or Inactive.' });
  try {
    const { rows } = await db.query(
      `SELECT volunteer_id, full_name, email, phone, city, region, join_date, status
         FROM volunteer
        WHERE ($1::text IS NULL OR status = $1)
          AND ($2::text IS NULL OR full_name ILIKE '%' || $2 || '%' OR phone ILIKE '%' || $2 || '%')
        ORDER BY volunteer_id`,
      [status, search]
    );
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/volunteers/:id -> one volunteer
router.get('/:id', VIEW, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid volunteer id.' });
  try {
    const { rows } = await db.query(
      `SELECT volunteer_id, full_name, email, phone, city, region, join_date, status
         FROM volunteer WHERE volunteer_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Volunteer not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// POST /api/volunteers -> create (join_date defaults to today, status to Active)
router.post('/', MANAGE, async (req, res, next) => {
  const b = req.body || {};
  const full_name = clean(b.full_name), phone = clean(b.phone);
  if (!full_name) return res.status(400).json({ error: 'Full name is required.' });
  if (!phone) return res.status(400).json({ error: 'Phone number is required.' });
  try {
    const { rows } = await db.query(
      `INSERT INTO volunteer (full_name, email, phone, city, region, join_date)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE))
       RETURNING *`,
      [full_name, clean(b.email), phone, clean(b.city), clean(b.region), clean(b.join_date)]
    );
    res.status(201).json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/volunteers/:id -> edit details (status optional: use it to re-activate)
router.put('/:id', MANAGE, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid volunteer id.' });
  const b = req.body || {};
  const full_name = clean(b.full_name), phone = clean(b.phone), status = clean(b.status);
  if (!full_name) return res.status(400).json({ error: 'Full name is required.' });
  if (!phone) return res.status(400).json({ error: 'Phone number is required.' });
  if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Status must be Active or Inactive.' });
  try {
    const { rows } = await db.query(
      `UPDATE volunteer
          SET full_name = $1, email = $2, phone = $3, city = $4, region = $5,
              join_date = COALESCE($6::date, join_date),
              status = COALESCE($7::text, status)
        WHERE volunteer_id = $8
        RETURNING *`,
      [full_name, clean(b.email), phone, clean(b.city), clean(b.region), clean(b.join_date), status, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Volunteer not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PATCH /api/volunteers/:id/deactivate -> uses Sausan's procedure (no DELETE for volunteers)
router.patch('/:id/deactivate', MANAGE, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid volunteer id.' });
  try {
    await db.query('CALL deactivate_volunteer($1::int)', [id]);
    res.json({ message: 'Volunteer deactivated.' });
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
