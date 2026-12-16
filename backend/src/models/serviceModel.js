const pool = require('../config/database');

// Every query names the shop, so one shop can never reach another's rows.
async function findActive(shopId) {
  const result = await pool.query(
    'SELECT id, name, description, price, duration_minutes FROM services WHERE shop_id = $1 AND is_active ORDER BY name',
    [shopId],
  );
  return result.rows;
}

async function findAll(shopId) {
  const result = await pool.query('SELECT * FROM services WHERE shop_id = $1 ORDER BY is_active DESC, name', [shopId]);
  return result.rows;
}

async function findById(shopId, id) {
  const result = await pool.query('SELECT * FROM services WHERE shop_id = $1 AND id = $2', [shopId, id]);
  return result.rows[0] || null;
}

async function create(shopId, service) {
  const result = await pool.query(`
    INSERT INTO services (shop_id, name, description, price, duration_minutes, is_active)
    VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
  `, [shopId, service.name, service.description, service.price, service.duration_minutes, service.is_active]);
  return result.rows[0];
}

async function update(shopId, id, service) {
  const result = await pool.query(`
    UPDATE services SET name = $3, description = $4, price = $5, duration_minutes = $6, is_active = $7, updated_at = NOW()
    WHERE shop_id = $1 AND id = $2 RETURNING *
  `, [shopId, id, service.name, service.description, service.price, service.duration_minutes, service.is_active]);
  return result.rows[0] || null;
}

module.exports = { findActive, findAll, findById, create, update };
