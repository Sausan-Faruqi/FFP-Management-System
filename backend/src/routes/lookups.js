// backend/src/routes/lookups.js
// Small lists used to fill dropdowns. Mounted at /api/lookups in index.js.
// More lookups (active volunteers, open campaigns, ...) are added here in later modules.
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { handleDbError } = require('../utils/http');

router.use(authenticate);

// GET /api/lookups/staff -> only id + name (for the campaign-lead dropdown). A,C
router.get('/staff', authorize('Administrator', 'Coordinator'), async (req, res, next) => {
  try {
    const { rows } = await db.query('SELECT staff_id, full_name FROM staff ORDER BY full_name');
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
