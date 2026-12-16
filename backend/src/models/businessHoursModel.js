const pool = require('../config/database');

async function findAll(shopId) {
  const result = await pool.query(
    'SELECT day_of_week, opening_time, closing_time, is_closed FROM business_hours WHERE shop_id = $1 ORDER BY day_of_week',
    [shopId],
  );
  return result.rows;
}

async function findByDay(shopId, day) {
  const result = await pool.query('SELECT * FROM business_hours WHERE shop_id = $1 AND day_of_week = $2', [shopId, day]);
  return result.rows[0] || null;
}

async function update(shopId, hours) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of hours) {
      await client.query(`
        INSERT INTO business_hours (shop_id, day_of_week, opening_time, closing_time, is_closed)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (shop_id, day_of_week) DO UPDATE
        SET opening_time = EXCLUDED.opening_time, closing_time = EXCLUDED.closing_time, is_closed = EXCLUDED.is_closed
      `, [shopId, item.day_of_week, item.is_closed ? null : item.opening_time, item.is_closed ? null : item.closing_time, item.is_closed]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  return findAll(shopId);
}

async function findOverride(shopId, date) {
  const result = await pool.query('SELECT day, is_closed, opening_time, closing_time FROM date_overrides WHERE shop_id = $1 AND day = $2', [shopId, date]);
  return result.rows[0] || null;
}

async function findOverridesFrom(shopId, date) {
  const result = await pool.query('SELECT day, is_closed, opening_time, closing_time FROM date_overrides WHERE shop_id = $1 AND day >= $2 ORDER BY day', [shopId, date]);
  return result.rows;
}

async function saveOverride(shopId, date, { is_closed, opening_time, closing_time }) {
  const result = await pool.query(`
    INSERT INTO date_overrides (shop_id, day, is_closed, opening_time, closing_time)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (shop_id, day) DO UPDATE
    SET is_closed = EXCLUDED.is_closed, opening_time = EXCLUDED.opening_time, closing_time = EXCLUDED.closing_time
    RETURNING day, is_closed, opening_time, closing_time
  `, [shopId, date, is_closed, is_closed ? null : opening_time, is_closed ? null : closing_time]);
  return result.rows[0];
}

async function removeOverride(shopId, date) {
  await pool.query('DELETE FROM date_overrides WHERE shop_id = $1 AND day = $2', [shopId, date]);
}

module.exports = { findAll, findByDay, update, findOverride, findOverridesFrom, saveOverride, removeOverride };
