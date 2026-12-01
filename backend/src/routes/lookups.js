// backend/src/routes/lookups.js
// Small lists used to fill dropdowns. Mounted at /api/lookups in index.js.
// More lookups are added here in later modules.
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { handleDbError } = require('../utils/http');

router.use(authenticate);
const AC = authorize('Administrator', 'Coordinator');

// GET /api/lookups/staff -> id + name only (campaign-lead dropdown). A,C
router.get('/staff', AC, async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT staff_id, full_name FROM staff ORDER BY full_name');
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/lookups/volunteers -> ACTIVE volunteers only (new-assignment dropdown). A,C
router.get('/volunteers', AC, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT volunteer_id, full_name FROM volunteer WHERE status = 'Active' ORDER BY full_name");
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/lookups/open-campaigns -> Planned/Ongoing campaigns only (new-assignment dropdown). A,C
router.get('/open-campaigns', AC, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT campaign_id, campaign_name FROM campaign WHERE status IN ('Planned','Ongoing') ORDER BY campaign_name");
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

const AE = authorize('Administrator', 'Data Entry');

// GET /api/lookups/donors -> all donors (donation form dropdown). A,E
router.get('/donors', AE, async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT donor_id, donor_name, donor_type FROM donor ORDER BY donor_name');
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/lookups/beneficiaries -> ACTIVE beneficiaries only (distribution form dropdown). A,E
router.get('/beneficiaries', AE, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT beneficiary_id, full_name FROM beneficiary WHERE status = 'Active' ORDER BY full_name");
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/lookups/campaigns -> every campaign except Cancelled (donation form dropdown). A,E
router.get('/campaigns', AE, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      "SELECT campaign_id, campaign_name, status FROM campaign WHERE status <> 'Cancelled' ORDER BY campaign_name");
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/lookups/donations -> donations that still have something to give out
// (money with a balance left, or any in-kind donation). Distribution form dropdown. A,E
router.get('/donations', AE, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT d.donation_id, dn.donor_name, d.donation_type, d.item_description,
              CASE WHEN d.donation_type = 'Monetary' THEN d.amount - COALESCE(x.total, 0) END AS remaining
         FROM donation d
         JOIN donor dn ON dn.donor_id = d.donor_id
         LEFT JOIN (SELECT donation_id, SUM(amount_distributed) AS total FROM distribution GROUP BY donation_id) x
                ON x.donation_id = d.donation_id
        WHERE d.donation_type = 'In-kind' OR d.amount - COALESCE(x.total, 0) > 0
        ORDER BY d.donation_id DESC`);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
