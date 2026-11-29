// backend/src/routes/distributions.js
// Distributions module. Mounted at /api/distributions in index.js.
// Permissions: view (GET) = A,C,E | record/edit = A,E | NO DELETE route (distributions are permanent).
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const VIEW = authorize('Administrator', 'Coordinator', 'Data Entry');
const MANAGE = authorize('Administrator', 'Data Entry');
router.use(authenticate);

const SELECT_DISTRIBUTION = `
  SELECT x.distribution_id, x.donation_id, dn.donor_name, d.donation_type, c.campaign_name,
         x.beneficiary_id, b.full_name AS beneficiary_name, x.distribution_date,
         x.amount_distributed, x.item_description, x.remarks
    FROM distribution x
    JOIN donation d    ON d.donation_id = x.donation_id
    JOIN donor dn      ON dn.donor_id = d.donor_id
    JOIN beneficiary b ON b.beneficiary_id = x.beneficiary_id
    LEFT JOIN campaign c ON c.campaign_id = d.campaign_id`;

// Exactly one of amount / items must be filled (the database also enforces this).
function amountOrItems(b) {
  const amount = clean(b.amount_distributed), items = clean(b.item_description);
  if (amount !== null && items !== null) return { error: 'Enter either an amount or items, not both.' };
  if (amount === null && items === null) return { error: 'Enter an amount (money) or items (in-kind).' };
  if (amount !== null && (Number.isNaN(Number(amount)) || Number(amount) <= 0)) return { error: 'Amount must be greater than 0.' };
  return { amount, items };
}

// GET /api/distributions?donation_id=3&beneficiary_id=5
router.get('/', VIEW, async (req, res, next) => {
  const donationId = req.query.donation_id ? parseId(req.query.donation_id) : null;
  const beneficiaryId = req.query.beneficiary_id ? parseId(req.query.beneficiary_id) : null;
  if ((req.query.donation_id && !donationId) || (req.query.beneficiary_id && !beneficiaryId)) return res.status(400).json({ error: 'Invalid filter id.' });
  try {
    const { rows } = await db.query(
      `${SELECT_DISTRIBUTION}
        WHERE ($1::int IS NULL OR x.donation_id = $1) AND ($2::int IS NULL OR x.beneficiary_id = $2)
        ORDER BY x.distribution_id`, [donationId, beneficiaryId]);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/distributions/:id
router.get('/:id', VIEW, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid distribution id.' });
  try {
    const { rows } = await db.query(`${SELECT_DISTRIBUTION} WHERE x.distribution_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Distribution not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// POST /api/distributions -> Sausan's procedure distribute_donation.
// Triggers check: beneficiary Active, amount within the remaining balance, money vs in-kind match.
router.post('/', MANAGE, async (req, res, next) => {
  const b = req.body || {};
  const donationId = parseId(b.donation_id), beneficiaryId = parseId(b.beneficiary_id);
  if (!donationId) return res.status(400).json({ error: 'Please choose a donation.' });
  if (!beneficiaryId) return res.status(400).json({ error: 'Please choose a beneficiary.' });
  const v = amountOrItems(b);
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const call = await db.query(
      `CALL distribute_donation($1::int, $2::int, COALESCE($3::date, CURRENT_DATE), $4::numeric, $5::text, $6::text, NULL::int)`,
      [donationId, beneficiaryId, clean(b.distribution_date), v.amount, v.items, clean(b.remarks)]);
    const { rows } = await db.query(`${SELECT_DISTRIBUTION} WHERE x.distribution_id = $1`, [call.rows[0].p_id]);
    res.status(201).json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/distributions/:id -> edit beneficiary, date, amount/items, remarks.
// The source donation can never change (trigger). Balance rules are re-checked.
router.put('/:id', MANAGE, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid distribution id.' });
  const b = req.body || {};
  const beneficiaryId = parseId(b.beneficiary_id);
  if (!beneficiaryId) return res.status(400).json({ error: 'Please choose a beneficiary.' });
  const v = amountOrItems(b);
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const { rowCount } = await db.query(
      `UPDATE distribution
          SET beneficiary_id = $1, distribution_date = COALESCE($2::date, distribution_date),
              amount_distributed = $3::numeric, item_description = $4, remarks = $5
        WHERE distribution_id = $6`,
      [beneficiaryId, clean(b.distribution_date), v.amount, v.items, clean(b.remarks), id]);
    if (!rowCount) return res.status(404).json({ error: 'Distribution not found.' });
    const { rows } = await db.query(`${SELECT_DISTRIBUTION} WHERE x.distribution_id = $1`, [id]);
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
