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

module.exports = router;
