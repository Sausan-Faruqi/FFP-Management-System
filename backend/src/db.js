const { Pool } = require('pg');
// A pool reuses database connections across requests.
module.exports = new Pool({host:process.env.DB_HOST,port:Number(process.env.DB_PORT),database:process.env.DB_NAME,user:process.env.DB_USER,password:process.env.DB_PASSWORD});
