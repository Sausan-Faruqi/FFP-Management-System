// backend/src/routes/assignments.js
// Volunteer assignments. Mounted at /api/assignments in index.js.
// Permissions: everything = A,C (Data Entry has no access)
const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseId, clean, handleDbError } = require('../utils/http');

const ALLOWED = authorize('Administrator', 'Coordinator');
router.use(authenticate, ALLOWED);

// One SELECT used by the list and by single-row reads (shows names, not just ids).
const SELECT_ASSIGNMENT = `
  SELECT a.assignment_id, a.volunteer_id, v.full_name AS volunteer_name,
         a.campaign_id, c.campaign_name, c.status AS campaign_status,
         a.role_in_campaign, a.assigned_date, a.hours_contributed
    FROM volunteer_assignment a
    JOIN volunteer v ON v.volunteer_id = a.volunteer_id
    JOIN campaign  c ON c.campaign_id  = a.campaign_id`;

// Hours must be empty or a number >= 0. Returns an error text or null.
function hoursProblem(h) {
  if (h === null) return null;
  return Number.isNaN(Number(h)) || Number(h) < 0 ? 'Hours must be a number, 0 or more.' : null;
}

// GET /api/assignments?campaign_id=3&volunteer_id=5  (both filters optional)
router.get('/', async (req, res, next) => {
  const campaignId = req.query.campaign_id ? parseId(req.query.campaign_id) : null;
  const volunteerId = req.query.volunteer_id ? parseId(req.query.volunteer_id) : null;
  if ((req.query.campaign_id && !campaignId) || (req.query.volunteer_id && !volunteerId))
    return res.status(400).json({ error: 'Invalid filter id.' });
  try {
    const { rows } = await db.query(
      `${SELECT_ASSIGNMENT}
        WHERE ($1::int IS NULL OR a.campaign_id = $1) AND ($2::int IS NULL OR a.volunteer_id = $2)
        ORDER BY a.assignment_id`, [campaignId, volunteerId]);
    res.json(rows);
  } catch (err) { handleDbError(err, res, next); }
});

// GET /api/assignments/:id
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid assignment id.' });
  try {
    const { rows } = await db.query(`${SELECT_ASSIGNMENT} WHERE a.assignment_id = $1`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Assignment not found.' });
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// POST /api/assignments -> uses Sausan's procedure. Its triggers check that the volunteer is
// Active and the campaign is Planned/Ongoing, and the UNIQUE rule stops double assignment.
router.post('/', async (req, res, next) => {
  const b = req.body || {};
  const volunteerId = parseId(b.volunteer_id), campaignId = parseId(b.campaign_id);
  const hours = clean(b.hours_contributed);
  if (!volunteerId) return res.status(400).json({ error: 'Please choose a volunteer.' });
  if (!campaignId) return res.status(400).json({ error: 'Please choose a campaign.' });
  const problem = hoursProblem(hours);
  if (problem) return res.status(400).json({ error: problem });
  try {
    // NULL::int is the INOUT id; the new id comes back as p_id. COALESCE gives date/hours defaults.
    const call = await db.query(
      `CALL assign_volunteer($1::int, $2::int, $3::text, COALESCE($4::date, CURRENT_DATE), COALESCE($5::numeric, 0), NULL::int)`,
      [volunteerId, campaignId, clean(b.role_in_campaign), clean(b.assigned_date), hours]);
    const { rows } = await db.query(`${SELECT_ASSIGNMENT} WHERE a.assignment_id = $1`, [call.rows[0].p_id]);
    res.status(201).json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// PUT /api/assignments/:id -> edit role, date and hours only.
// (To change the volunteer or campaign, delete this assignment and create a new one.)
router.put('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid assignment id.' });
  const b = req.body || {};
  const hours = clean(b.hours_contributed);
  const problem = hoursProblem(hours);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const { rowCount } = await db.query(
      `UPDATE volunteer_assignment
          SET role_in_campaign = $1,
              assigned_date = COALESCE($2::date, assigned_date),
              hours_contributed = COALESCE($3::numeric, hours_contributed)
        WHERE assignment_id = $4`,
      [clean(b.role_in_campaign), clean(b.assigned_date), hours, id]);
    if (!rowCount) return res.status(404).json({ error: 'Assignment not found.' });
    const { rows } = await db.query(`${SELECT_ASSIGNMENT} WHERE a.assignment_id = $1`, [id]);
    res.json(rows[0]);
  } catch (err) { handleDbError(err, res, next); }
});

// DELETE /api/assignments/:id -> removes the assignment (nothing else refers to it)
router.delete('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid assignment id.' });
  try {
    const { rowCount } = await db.query('DELETE FROM volunteer_assignment WHERE assignment_id = $1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'Assignment not found.' });
    res.json({ message: 'Assignment removed.' });
  } catch (err) { handleDbError(err, res, next); }
});

module.exports = router;
