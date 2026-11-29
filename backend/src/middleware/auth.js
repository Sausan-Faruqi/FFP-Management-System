const jwt = require('jsonwebtoken');
const db = require('../db');
async function authenticate(req,res,next) {
  const header = req.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({error:'Login required'});
  let claims;
  try { claims = jwt.verify(header.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']}); }
  catch { return res.status(401).json({error:'Invalid or expired token'}); }
  try {
    // Read the current role, rather than trusting a potentially outdated token.
    const {rows} = await db.query('SELECT staff_id, full_name, username, role FROM staff WHERE staff_id = $1',[claims.sub]);
    if (!rows.length) return res.status(401).json({error:'Account unavailable'});
    req.user = rows[0]; next();
  } catch(err) { next(err); }
}
function authorize(...roles) {
  return (req,res,next) => roles.includes(req.user.role) ? next() : res.status(403).json({error:'Access denied'});
}
module.exports = {authenticate,authorize};
