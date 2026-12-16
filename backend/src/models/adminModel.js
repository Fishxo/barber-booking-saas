const pool = require('../config/database');

async function findByUsername(username) {
  const result = await pool.query('SELECT id, shop_id, name, username, password_hash FROM admins WHERE username = $1', [username]);
  return result.rows[0] || null;
}

module.exports = { findByUsername };
