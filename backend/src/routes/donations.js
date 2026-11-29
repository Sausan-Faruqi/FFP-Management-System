// backend/src/routes/donations.js
// Donations module. Mounted at /api/donations in index.js.
// Permissions: view (GET) = A,C,E | record/edit = A,E | NO DELETE route (donations are permanent).
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const VIEW = authorize('Administrator', 'Coordinator', 'Data Entry');
const MANAGE = authorize('Administrator', 'Data Entry');
const TYPES = ['Monetary', 'In-kind'];
router.use(authenticate);

// One SELECT for list and single reads. Adds donor/campaign/staff names plus how much of a
// monetary donation has been distributed so far (distributions are summed once per donation).
const SELECT_DONATION = `
  SELECT d.donation_id, d.donor_id, dn.donor_name, d.campaign_id, c.campaign_name,
         d.staff_id, s.full_name AS recorded_by, d.donation_date, d.donation_type,
         d.amount, d.item_description, d.payment_method,
         COALESCE(x.total, 0) AS distributed,
         CASE WHEN d.donation_type = 'Monetary' THEN d.amount - COALESCE(x.total, 0) END AS remaining,
         COALESCE(x.n, 0) AS distribution_count
    FROM donation d
    JOIN donor dn ON dn.donor_id = d.donor_id
    JOIN staff s  ON s.staff_id  = d.staff_id
    LEFT JOIN campaign c ON c.campaign_id = d.campaign_id
    LEFT JOIN (SELECT donation_id, SUM(amount_distributed) AS total, COUNT(*) AS n
                 FROM distribution GROUP BY donation_id) x ON x.donation_id = d.donation_id`;

// Reads and checks the form. Returns {error} or {values}.
// Monetary needs an amount (items are ignored); In-kind needs items (amount is ignored).
function readForm(b) {
  const donorId = parseId(b.donor_id);
  const campaignRaw = clean(b.campaign_id);
  const campaignId = campaignRaw === null ? null : parseId(campaignRaw);
  const type = clean(b.donation_type);
  let amount = clean(b.amount), items = clean(b.item_description);
  if (!donorId) return { error: 'Please choose a donor.' };
  if (campaignRaw !== null && !campaignId) return { error: 'Invalid campaign.' };
  if (!type || !TYPES.includes(type)) return { error: 'Donation type must be Monetary or In-kind.' };
  if (type === 'Monetary') {
    if (amount === null || Number.isNaN(Number(amount)) || Number(amount) <= 0) return { error: 'A monetary donation needs an amount greater than 0.' };
    items = null;
  } else {
    if (!items) return { error: 'An in-kind donation needs a description of the items.' };
    amount = null;
  }
  return { values: { donorId, campaignId, type, amount, items, date: clean(b.donation_date), payment: clean(b.payment_method) } };
}

// GET /api/donations?type=Monetary&donor_id=3&campaign_id=2
router.get('/', VIEW, async (req, res, next) => {
  const type = clean(req.query.type);
  const donorId = req.query.donor_id ? parseId(req.query.donor_id) : null;
  const campaignId = req.query.campaign_id ? parseId(req.query.campaign_id) : null;
  if (type && !TYPES.includes(type)) return res.status(400).json({ error: 'Unknown donation type.' });
  if ((req.query.donor_id && !donorId) || (req.query.campaign_id && !campaignId)) return res.status(400).json({ error: 'Invalid filter id.' });
  try {
    const { rows } = await db.query(
      `${SELECT_DONATION}
        WHERE ($1::text IS NULL OR d.donation_type = $1)
          AND ($2::int IS NULL OR d.donor_id = $2)
          AND ($3::int IS NULL OR d.campaign_id = $3)
        ORDER BY d.donation_id`, [type, donorId, campaignId]);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/donations/:id/balance -> how much has been given out, how much is left
router.get('/:id/balance', VIEW, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid donation id.' });
  try {
    const { rows } = await db.query(
      `SELECT donation_id, donation_type, amount, distributed, remaining, distribution_count
         FROM (${SELECT_DONATION}) t WHERE donation_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Donation not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/donations/:id
router.get('/:id', VIEW, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid donation id.' });
  try {
    const { rows } = await db.query(`${SELECT_DONATION} WHERE d.donation_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Donation not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// POST /api/donations -> Sausan's procedure record_donation.
// The staff member is the logged-in user (req.user.staff_id). Anything sent as staff_id is ignored.
router.post('/', MANAGE, async (req, res, next) => {
  const f = readForm(req.body || {});
  if (f.error) return res.status(400).json({ error: f.error });
  const v = f.values;
  try {
    const call = await db.query(
      `CALL record_donation($1::int, $2::int, $3::int, COALESCE($4::date, CURRENT_DATE),
                            $5::text, $6::numeric, $7::text, $8::text, NULL::int)`,
      [v.donorId, v.campaignId, req.user.staff_id, v.date, v.type, v.amount, v.items, v.payment]);
    const { rows } = await db.query(`${SELECT_DONATION} WHERE d.donation_id = $1`, [call.rows[0].p_id]);
    res.status(201).json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/donations/:id -> edit (recording staff member never changes).
// Triggers block lowering the amount below what was already distributed and block changing the type
// once distributions exist.
router.put('/:id', MANAGE, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid donation id.' });
  const f = readForm(req.body || {});
  if (f.error) return res.status(400).json({ error: f.error });
  const v = f.values;
  try {
    const { rowCount } = await db.query(
      `UPDATE donation
          SET donor_id = $1, campaign_id = $2, donation_date = COALESCE($3::date, donation_date),
              donation_type = $4, amount = $5::numeric, item_description = $6, payment_method = $7
        WHERE donation_id = $8`,
      [v.donorId, v.campaignId, v.date, v.type, v.amount, v.items, v.payment, id]);
    if (!rowCount) return res.status(404).json({ error: 'Donation not found.' });
    const { rows } = await db.query(`${SELECT_DONATION} WHERE d.donation_id = $1`, [id]);
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
