// backend/src/routes/reports.js
// Reports. Mounted at /api/reports in index.js. Permissions: Administrator ONLY.
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, handleDbError } = require('../utils/http');

router.use(authenticate, authorize('Administrator'));

// GET /api/reports/campaigns?campaign_id=3 -> uses Sausan's function campaign_summary (id or all)
router.get('/campaigns', async (req, res, next) => {
  const id = req.query.campaign_id ? parseId(req.query.campaign_id) : null;
  if (req.query.campaign_id && !id) return res.status(400).json({ error: 'Invalid campaign id.' });
  try {
    const { rows } = await db.query('SELECT * FROM campaign_summary($1::int)', [id]);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/reports/donations -> totals, totals per donor, totals per month
router.get('/donations', async (req, res, next) => {
  try {
    const totals = await db.query(
      `SELECT t.*, t.monetary_received - t.monetary_distributed AS monetary_remaining
         FROM (SELECT COUNT(*) AS donation_count,
                      COUNT(*) FILTER (WHERE donation_type = 'Monetary') AS monetary_count,
                      COUNT(*) FILTER (WHERE donation_type = 'In-kind') AS in_kind_count,
                      COALESCE(SUM(amount), 0) AS monetary_received,
                      (SELECT COALESCE(SUM(amount_distributed), 0) FROM distribution) AS monetary_distributed
                 FROM donation) t`);
    const byDonor = await db.query(
      `SELECT dn.donor_id, dn.donor_name, dn.donor_type, COUNT(d.donation_id) AS donation_count,
              COALESCE(SUM(d.amount), 0) AS monetary_total,
              COUNT(*) FILTER (WHERE d.donation_type = 'In-kind') AS in_kind_count
         FROM donor dn LEFT JOIN donation d ON d.donor_id = dn.donor_id
        GROUP BY dn.donor_id, dn.donor_name, dn.donor_type
        ORDER BY monetary_total DESC, dn.donor_name`);
    const byMonth = await db.query(
      `SELECT to_char(date_trunc('month', donation_date), 'YYYY-MM') AS month,
              COUNT(*) AS donation_count, COALESCE(SUM(amount), 0) AS monetary_total
         FROM donation GROUP BY 1 ORDER BY 1`);
    res.json({ totals: totals.rows[0], by_donor: byDonor.rows, by_month: byMonth.rows });
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/reports/volunteers -> campaigns joined and hours per volunteer
router.get('/volunteers', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT v.volunteer_id, v.full_name, v.status, COUNT(a.assignment_id) AS campaigns_joined,
              COALESCE(SUM(a.hours_contributed), 0) AS total_hours
         FROM volunteer v LEFT JOIN volunteer_assignment a ON a.volunteer_id = v.volunteer_id
        GROUP BY v.volunteer_id, v.full_name, v.status
        ORDER BY total_hours DESC, v.full_name`);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
