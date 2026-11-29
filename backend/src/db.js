const { Pool, types } = require('pg');
// DATE columns come back as plain 'YYYY-MM-DD' text. Without this, pg turns them into JS Date
// objects and the JSON can show the previous day in some time zones (e.g. Karachi, UTC+5).
types.setTypeParser(1082, (value) => value);
// A pool reuses database connections across requests.
module.exports = new Pool({host:process.env.DB_HOST,port:Number(process.env.DB_PORT),database:process.env.DB_NAME,user:process.env.DB_USER,password:process.env.DB_PASSWORD});
