// backend/src/utils/http.js
// Small helpers shared by EVERY route file we write in Phase C.

// Turns "12" into 12. Returns null if it is not a valid positive whole number.
function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

// Trims text. Empty text becomes null, so blank optional fields do not clash
// with UNIQUE columns (two blank emails would otherwise count as duplicates).
function clean(v) {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
}

// Friendly messages for specific UNIQUE constraints (add more in later modules).
const uniqueMessages = {
  volunteer_phone_key: 'That phone number is already used by another volunteer.',
  volunteer_email_key: 'That email is already used by another volunteer.',
  staff_username_key: 'That username is already taken.',
  staff_email_key: 'That email is already used by another staff member.',
  volunteer_assignment_volunteer_id_campaign_id_key: 'This volunteer is already assigned to that campaign.',
};

// Converts a PostgreSQL error into a clean JSON reply. Never sends stack traces.
// If the error is not one we know, it is passed on to the server's 500 handler.
function handleDbError(err, res, next) {
  switch (err.code) {
    case 'P0001': // raised by Sausan's triggers/procedures: message is already readable
      return res.status(400).json({ error: err.message });
    case '23505': // UNIQUE violated
      return res.status(409).json({ error: uniqueMessages[err.constraint] || 'This value already exists (duplicate).' });
    case '23514': // CHECK violated
      return res.status(400).json({ error: 'A value is not allowed (check rule failed). Please review the form.' });
    case '23503': // FOREIGN KEY
      return res.status(400).json({ error: 'This record is linked to other records, or a selected item does not exist.' });
    case '23502': // NOT NULL
      return res.status(400).json({ error: 'A required field is missing.' });
    case '22P02': case '22007': case '22008': case '22003': // bad number/date format
      return res.status(400).json({ error: 'A number or date has an invalid format.' });
    case '22001': // text too long
      return res.status(400).json({ error: 'A text value is too long.' });
    default:
      return next(err);
  }
}

module.exports = { parseId, clean, handleDbError };
