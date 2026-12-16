const { Pool, types } = require('pg');

// Keep DATE columns as 'YYYY-MM-DD' text so timezones cannot shift the day.
types.setTypeParser(types.builtins.DATE, (value) => value);

// A database on this computer needs no encryption; a hosted one such as Supabase does.
const isLocalDatabase = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(process.env.DATABASE_URL || '');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocalDatabase ? false : { rejectUnauthorized: false },
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error);
});

pool.isLocalDatabase = isLocalDatabase;

module.exports = pool;
