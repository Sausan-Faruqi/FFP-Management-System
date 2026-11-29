// backend/src/routes/dashboard.js
// Dashboard numbers. Mounted at /api/dashboard in index.js. Permissions: A,C,E (each sees its own set).
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { handleDbError } = require('../utils/http');

router.use(authenticate, authorize('Administrator', 'Coordinator', 'Data Entry'));

// Which numbers each role may see.
const FIELDS = {
  Administrator: ['active_volunteers', 'ongoing_campaigns', 'planned_campaigns', 'active_beneficiaries', 'total_donations',
                  'monetary_received', 'monetary_distributed', 'total_distributions', 'total_hours', 'staff_count'],
  Coordinator:   ['active_volunteers', 'ongoing_campaigns', 'planned_campaigns', 'total_assignments', 'total_hours'],
  'Data Entry':  ['active_volunteers', 'active_beneficiaries', 'total_donations', 'my_donations', 'total_distributions'],
};

// GET /api/dashboard
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM volunteer WHERE status = 'Active')            AS active_volunteers,
         (SELECT COUNT(*) FROM campaign WHERE status = 'Ongoing')            AS ongoing_campaigns,
         (SELECT COUNT(*) FROM campaign WHERE status = 'Planned')            AS planned_campaigns,
         (SELECT COUNT(*) FROM beneficiary WHERE status = 'Active')          AS active_beneficiaries,
         (SELECT COUNT(*) FROM donation)                                     AS total_donations,
         (SELECT COALESCE(SUM(amount), 0) FROM donation WHERE donation_type = 'Monetary') AS monetary_received,
         (SELECT COALESCE(SUM(amount_distributed), 0) FROM distribution)     AS monetary_distributed,
         (SELECT COUNT(*) FROM distribution)                                 AS total_distributions,
         (SELECT COUNT(*) FROM volunteer_assignment)                         AS total_assignments,
         (SELECT COALESCE(SUM(hours_contributed), 0) FROM volunteer_assignment) AS total_hours,
         (SELECT COUNT(*) FROM donation WHERE staff_id = $1)                 AS my_donations,
         (SELECT COUNT(*) FROM staff)                                        AS staff_count`,
      [req.user.staff_id]);
    const all = rows[0], stats = {};
    for (const key of FIELDS[req.user.role]) stats[key] = all[key];
    res.json({ role: req.user.role, stats });
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
