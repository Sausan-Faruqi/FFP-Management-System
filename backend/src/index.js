require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const {authenticate,authorize} = require('./middleware/auth');
if(!process.env.JWT_SECRET || process.env.JWT_SECRET.length<32 || process.env.JWT_SECRET.startsWith('replace_')) throw new Error('Set a random JWT_SECRET of at least 32 characters in .env');
const app = express();
app.use(cors({origin:process.env.CLIENT_ORIGIN || 'http://localhost:5173'}));
app.use(express.json({limit:'100kb'}));
app.get('/api/health',(req,res)=>res.json({status:'ok'}));
app.get('/api/db-check',async(req,res,next)=>{try{await db.query('SELECT 1');res.json({database:'connected'});}catch(err){next(err);}});
app.use('/api/auth',require('./routes/auth'));
// ---- business routes (Phase C): one line per module ----
app.use('/api/volunteers',require('./routes/volunteers'));
app.use('/api/campaigns',require('./routes/campaigns'));
app.use('/api/assignments',require('./routes/assignments'));
app.use('/api/donors',require('./routes/donors'));
app.use('/api/beneficiaries',require('./routes/beneficiaries'));
app.use('/api/donations',require('./routes/donations'));
app.use('/api/distributions',require('./routes/distributions'));
app.use('/api/staff',require('./routes/staff'));
app.use('/api/reports',require('./routes/reports'));
app.use('/api/dashboard',require('./routes/dashboard'));
app.use('/api/lookups',require('./routes/lookups'));
// Temporary authorization test; not the final staff endpoint.
app.get('/api/admin-check',authenticate,authorize('Administrator'),(req,res)=>res.json({message:'Administrator access granted'}));
app.use((req,res)=>res.status(404).json({error:'Route not found'}));
app.use((err,req,res,next)=>{console.error(err.message);res.status(500).json({error:'Server or database error'});});
async function start(){await db.query('SELECT 1');app.listen(Number(process.env.PORT||5000),'127.0.0.1',()=>console.log('FFP API ready'));}
start().catch(err=>{console.error('Startup failed:',err.message);process.exit(1);});
