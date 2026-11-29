const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const {authenticate} = require('../middleware/auth');
router.post('/login',async(req,res,next)=>{
  const {username,password} = req.body || {};
  if(typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password || Buffer.byteLength(password)>72) return res.status(400).json({error:'Valid username and password required'});
  try {
    const {rows} = await db.query('SELECT staff_id, full_name, username, role, password_hash FROM staff WHERE username = $1',[username.trim()]);
    const user = rows[0];
    if(!user || !(await bcrypt.compare(password,user.password_hash))) return res.status(401).json({error:'Invalid credentials'});
    const {password_hash,...profile} = user;
    const token = jwt.sign({sub:String(user.staff_id)},process.env.JWT_SECRET,{algorithm:'HS256',expiresIn:'2h'});
    res.json({token,user:profile});
  } catch(err){next(err);}
});
router.get('/me',authenticate,(req,res)=>res.json({user:req.user}));
module.exports = router;
