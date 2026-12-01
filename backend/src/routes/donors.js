// backend/src/routes/donors.js
// Donors module. Mounted at /api/donors in index.js.
// Permissions: everything = A,E (Coordinator has no access)
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const TYPES = ['Individual', 'Organization', 'Anonymous'];
router.use(authenticate, authorize('Administrator', 'Data Entry'));

// GET /api/donors?type=Individual&search=khan
router.get('/', async (req, res, next) => {
  const type = clean(req.query.type), search = clean(req.query.search);
  if (type && !TYPES.includes(type)) return res.status(400).json({ error: 'Unknown donor type.' });
  try {
    const { rows } = await db.query(
      `SELECT donor_id, donor_name, donor_type, email, phone, city
         FROM donor
        WHERE ($1::text IS NULL OR donor_type = $1)
          AND ($2::text IS NULL OR donor_name ILIKE '%' || $2 || '%' OR city ILIKE '%' || $2 || '%')
        ORDER BY donor_id`, [type, search]);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/donors/:id
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid donor id.' });
  try {
    const { rows } = await db.query(
      'SELECT donor_id, donor_name, donor_type, email, phone, city FROM donor WHERE donor_id = $1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Donor not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// Checks the form. Returns an error text or null.
function problem(name, type) {
  if (!name) return 'Donor name is required.';
  if (!type || !TYPES.includes(type)) return 'Donor type must be Individual, Organization or Anonymous.';
  return null;
}

// POST /api/donors
router.post('/', async (req, res, next) => {
  const b = req.body || {};
  const name = clean(b.donor_name), type = clean(b.donor_type);
  const p = problem(name, type);
  if (p) return res.status(400).json({ error: p });
  try {
    const { rows } = await db.query(
      `INSERT INTO donor (donor_name, donor_type, email, phone, city)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name, type, clean(b.email), clean(b.phone), clean(b.city)]);
    res.status(201).json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/donors/:id (send every field; blank optional fields are cleared)
router.put('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid donor id.' });
  const b = req.body || {};
  const name = clean(b.donor_name), type = clean(b.donor_type);
  const p = problem(name, type);
  if (p) return res.status(400).json({ error: p });
  try {
    const { rows } = await db.query(
      `UPDATE donor SET donor_name = $1, donor_type = $2, email = $3, phone = $4, city = $5
        WHERE donor_id = $6 RETURNING *`,
      [name, type, clean(b.email), clean(b.phone), clean(b.city), id]);
    if (!rows.length) return res.status(404).json({ error: 'Donor not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// DELETE /api/donors/:id -> only works if the donor has no donations (foreign key)
router.delete('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid donor id.' });
  try {
    const { rowCount } = await db.query('DELETE FROM donor WHERE donor_id = $1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'Donor not found.' });
    res.json({ message: 'Donor deleted.' });
  } catch (err) {
    if (err.code === '23503') return res.status(409).json({ error: 'This donor has recorded donations, so it cannot be deleted.' });
    handleDbError(err, res, next);
  }
});

module.exports = router;
