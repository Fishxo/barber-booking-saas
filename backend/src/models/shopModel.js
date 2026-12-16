const pool = require('../config/database');

const PUBLIC = 'id, slug, name, phone, address';

async function findBySlug(slug) {
  const result = await pool.query(`SELECT ${PUBLIC}, is_active FROM shops WHERE slug = $1`, [slug]);
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await pool.query(`SELECT ${PUBLIC}, is_active FROM shops WHERE id = $1`, [id]);
  return result.rows[0] || null;
}

async function update(id, { name, phone, address }) {
  const result = await pool.query(`UPDATE shops SET name = $2, phone = $3, address = $4 WHERE id = $1 RETURNING ${PUBLIC}`, [id, name, phone, address]);
  return result.rows[0];
}

// Counts only: the platform owner does not see any shop's customers.
async function findAllWithCounts() {
  const result = await pool.query(`
    SELECT s.id, s.slug, s.name, s.phone, s.is_active, s.created_at,
           (SELECT COUNT(*)::int FROM appointments a WHERE a.shop_id = s.id) AS bookings
    FROM shops s ORDER BY s.created_at DESC
  `);
  return result.rows;
}

async function setActive(id, isActive) {
  const result = await pool.query('UPDATE shops SET is_active = $2 WHERE id = $1 RETURNING id, is_active', [id, isActive]);
  return result.rows[0] || null;
}

// A new shop arrives ready to take bookings: its owner, one barber, opening hours and services.
async function createWithOwner({ slug, shopName, phone, address, ownerName, username, passwordHash }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const shop = (await client.query(
      `INSERT INTO shops (slug, name, phone, address) VALUES ($1, $2, $3, $4) RETURNING ${PUBLIC}`,
      [slug, shopName, phone, address],
    )).rows[0];
    const owner = (await client.query(
      'INSERT INTO admins (shop_id, name, username, password_hash) VALUES ($1, $2, $3, $4) RETURNING id',
      [shop.id, ownerName, username, passwordHash],
    )).rows[0];
    await client.query('INSERT INTO barbers (shop_id, name) VALUES ($1, $2)', [shop.id, ownerName]);
    await client.query(`
      INSERT INTO business_hours (shop_id, day_of_week, opening_time, closing_time, is_closed)
      SELECT $1, day,
             CASE WHEN day = 0 THEN NULL ELSE TIME '09:00' END,
             CASE WHEN day = 0 THEN NULL WHEN day = 6 THEN TIME '16:00' ELSE TIME '18:00' END,
             day = 0
      FROM generate_series(0, 6) AS day
    `, [shop.id]);
    await client.query(`
      INSERT INTO services (shop_id, name, description, price, duration_minutes)
      VALUES ($1, 'Classic Haircut', 'A tailored haircut with a clean finish.', 25, 30),
             ($1, 'Beard Trim', 'Detailed beard shaping and trimming.', 15, 20),
             ($1, 'Haircut & Beard', 'A complete haircut and beard grooming service.', 35, 45)
    `, [shop.id]);
    await client.query('COMMIT');
    return { shop, owner };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { findBySlug, findById, update, findAllWithCounts, setActive, createWithOwner };
