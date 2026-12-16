const pool = require('../config/database');

// The first of these is used when a request names no barber.
const ORDER = 'ORDER BY is_active DESC, created_at, id';

async function findActive(shopId) {
  const result = await pool.query(`SELECT id, name FROM barbers WHERE shop_id = $1 AND is_active ${ORDER}`, [shopId]);
  return result.rows;
}

async function findAll(shopId) {
  const result = await pool.query(`SELECT id, name, is_active FROM barbers WHERE shop_id = $1 ${ORDER}`, [shopId]);
  return result.rows;
}

async function create(shopId, name) {
  const result = await pool.query('INSERT INTO barbers (shop_id, name) VALUES ($1, $2) RETURNING id, name, is_active', [shopId, name]);
  return result.rows[0];
}

// Refuses to hide the only barber left, or customers could not book at all.
async function update(shopId, id, name, isActive) {
  const result = await pool.query(`
    UPDATE barbers SET name = $3, is_active = $4
    WHERE shop_id = $1 AND id = $2
      AND ($4 OR EXISTS (SELECT 1 FROM barbers WHERE shop_id = $1 AND is_active AND id <> $2))
    RETURNING id, name, is_active
  `, [shopId, id, name, isActive]);
  return result.rows[0] || null;
}

module.exports = { findActive, findAll, create, update };
