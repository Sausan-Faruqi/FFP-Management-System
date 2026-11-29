// backend/src/routes/campaigns.js
// Campaigns module. Mounted at /api/campaigns in index.js.
// Permissions: view = A,C,E | create/edit/delete = A,C
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const VIEW = authorize('Administrator', 'Coordinator', 'Data Entry');
const MANAGE = authorize('Administrator', 'Coordinator');
const STATUSES = ['Planned', 'Ongoing', 'Completed', 'Cancelled'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

router.use(authenticate);

// Same SELECT is used by the list and the single-campaign route.
const SELECT_CAMPAIGN = `
  SELECT c.campaign_id, c.campaign_name, c.description, c.location, c.start_date,
         c.end_date, c.budget, c.status, c.staff_id, s.full_name AS lead_name
    FROM campaign c JOIN staff s ON s.staff_id = c.staff_id`;

// Checks the form fields. Returns an error text, or null if everything is fine.
function validate(b, v) {
  if (!v.campaign_name) return 'Campaign name is required.';
  if (!v.staff_id) return 'Please choose a campaign lead.';
  if (!v.start_date) return 'Start date is required.';
  if (v.status && !STATUSES.includes(v.status)) return 'Status must be Planned, Ongoing, Completed or Cancelled.';
  if (v.budget !== null && (Number.isNaN(Number(v.budget)) || Number(v.budget) < 0)) return 'Budget must be a number, 0 or more.';
  if (ISO.test(v.start_date) && v.end_date && ISO.test(v.end_date) && v.end_date < v.start_date) return 'End date cannot be before the start date.';
  return null;
}
function fields(b) {
  return {
    campaign_name: clean(b.campaign_name), staff_id: parseId(b.staff_id), description: clean(b.description),
    location: clean(b.location), start_date: clean(b.start_date), end_date: clean(b.end_date),
    budget: clean(b.budget), status: clean(b.status),
  };
}

// GET /api/campaigns?status=Ongoing&search=food
router.get('/', VIEW, async (req, res, next) => {
  const status = clean(req.query.status), search = clean(req.query.search);
  if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status.' });
  try {
    const { rows } = await db.query(
      `${SELECT_CAMPAIGN}
        WHERE ($1::text IS NULL OR c.status = $1)
          AND ($2::text IS NULL OR c.campaign_name ILIKE '%' || $2 || '%' OR c.location ILIKE '%' || $2 || '%')
        ORDER BY c.campaign_id`, [status, search]);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/campaigns/:id
router.get('/:id', VIEW, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid campaign id.' });
  try {
    const { rows } = await db.query(`${SELECT_CAMPAIGN} WHERE c.campaign_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Campaign not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// POST /api/campaigns  (status defaults to Planned)
router.post('/', MANAGE, async (req, res, next) => {
  const v = fields(req.body || {});
  const problem = validate(req.body, v);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const { rows } = await db.query(
      `INSERT INTO campaign (staff_id, campaign_name, description, location, start_date, end_date, budget, status)
       VALUES ($1, $2, $3, $4, $5::date, $6::date, $7::numeric, COALESCE($8::text, 'Planned'))
       RETURNING campaign_id`,
      [v.staff_id, v.campaign_name, v.description, v.location, v.start_date, v.end_date, v.budget, v.status]);
    const full = await db.query(`${SELECT_CAMPAIGN} WHERE c.campaign_id = $1`, [rows[0].campaign_id]);
    res.status(201).json(full.rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/campaigns/:id
router.put('/:id', MANAGE, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid campaign id.' });
  const v = fields(req.body || {});
  const problem = validate(req.body, v);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const { rows } = await db.query(
      `UPDATE campaign
          SET staff_id = $1, campaign_name = $2, description = $3, location = $4,
              start_date = $5::date, end_date = $6::date, budget = $7::numeric,
              status = COALESCE($8::text, status)
        WHERE campaign_id = $9
        RETURNING campaign_id`,
      [v.staff_id, v.campaign_name, v.description, v.location, v.start_date, v.end_date, v.budget, v.status, id]);
    if (!rows.length) return res.status(404).json({ error: 'Campaign not found.' });
    const full = await db.query(`${SELECT_CAMPAIGN} WHERE c.campaign_id = $1`, [id]);
    res.json(full.rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// DELETE /api/campaigns/:id  (only works if nothing refers to the campaign)
router.delete('/:id', MANAGE, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid campaign id.' });
  try {
    const { rowCount } = await db.query('DELETE FROM campaign WHERE campaign_id = $1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'Campaign not found.' });
    res.json({ message: 'Campaign deleted.' });
  } catch (err) {
    if (err.code === '23503') return res.status(409).json({ error: 'This campaign has volunteers or donations linked to it, so it cannot be deleted. Set its status to Cancelled instead.' });
    handleDbError(err, res, next);
  }
});

module.exports = router;
