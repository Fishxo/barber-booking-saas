const pool = require('../config/database');

async function findBlocking(barberId, date) {
  const result = await pool.query(`
    SELECT id, start_time, end_time, status
    FROM appointments
    WHERE appointment_date = $1
      AND barber_id = $2
      AND status IN ('PENDING', 'APPROVED')
    ORDER BY start_time
  `, [date, barberId]);
  return result.rows;
}

// The line is first come, first served: numbered per barber and day by when the request was made.
// Customers and the admin both read this, so they always see the same number.
const QUEUE_NUMBER = `
  CASE WHEN a.status IN ('PENDING', 'APPROVED', 'COMPLETED') THEN (
    SELECT COUNT(*)::int + 1 FROM appointments o
    WHERE o.appointment_date = a.appointment_date
      AND o.barber_id = a.barber_id
      AND o.status IN ('PENDING', 'APPROVED', 'COMPLETED')
      AND (o.created_at, o.id) < (a.created_at, a.id)
  ) END AS queue_number
`;

// people_ahead: accepted customers still waiting who asked before this one.
const CUSTOMER_APPOINTMENT = `
  SELECT a.id, a.customer_name, a.customer_phone, a.appointment_date,
         a.start_time, a.end_time, a.status, a.booking_reference,
         s.name AS service_name, s.price, s.duration_minutes, b.name AS barber_name,
         ${QUEUE_NUMBER},
         CASE WHEN a.status = 'APPROVED' THEN (
           SELECT COUNT(*)::int FROM appointments o
           WHERE o.appointment_date = a.appointment_date
             AND o.barber_id = a.barber_id
             AND o.status = 'APPROVED'
             AND (o.created_at, o.id) < (a.created_at, a.id)
         ) END AS people_ahead
  FROM appointments a
  JOIN services s ON s.id = a.service_id
  JOIN barbers b ON b.id = a.barber_id
`;

async function findByReference(reference) {
  const result = await pool.query(`${CUSTOMER_APPOINTMENT} WHERE a.booking_reference = $1`, [reference]);
  return result.rows[0] || null;
}

// A phone number alone shows nothing: the caller must also hold one of its booking references.
async function findForCustomer(shopId, phone, reference) {
  const result = await pool.query(`
    ${CUSTOMER_APPOINTMENT}
    WHERE a.shop_id = $1 AND a.customer_phone = $2
      AND EXISTS (SELECT 1 FROM appointments p WHERE p.shop_id = $1 AND p.customer_phone = $2 AND p.booking_reference = $3)
    ORDER BY a.appointment_date DESC, a.start_time DESC, a.created_at DESC
  `, [shopId, phone, reference]);
  return result.rows;
}

const ADMIN_APPOINTMENT = `
  SELECT a.*, s.name AS service_name, s.price, s.duration_minutes, b.name AS barber_name, ${QUEUE_NUMBER}
  FROM appointments a
  JOIN services s ON s.id = a.service_id
  JOIN barbers b ON b.id = a.barber_id
  WHERE a.shop_id = $1
`;

async function findAll(shopId) {
  const result = await pool.query(`${ADMIN_APPOINTMENT} ORDER BY a.appointment_date DESC, a.start_time DESC`, [shopId]);
  return result.rows;
}

async function findById(shopId, id) {
  const result = await pool.query(`${ADMIN_APPOINTMENT} AND a.id = $2`, [shopId, id]);
  return result.rows[0] || null;
}

// The database trigger refuses a time this barber already has, even when two people book at once.
async function create(appointment) {
  const result = await pool.query(`
    INSERT INTO appointments
      (shop_id, customer_name, customer_phone, service_id, barber_id, appointment_date, start_time, end_time, booking_reference)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING booking_reference
  `, [appointment.shop_id, appointment.customer_name, appointment.customer_phone, appointment.service_id, appointment.barber_id,
      appointment.appointment_date, appointment.start_time, appointment.end_time, appointment.booking_reference]);
  return result.rows[0];
}

async function updateStatus(shopId, id, status) {
  const result = await pool.query('UPDATE appointments SET status = $3 WHERE shop_id = $1 AND id = $2 RETURNING *', [shopId, id, status]);
  return result.rows[0] || null;
}

async function remove(shopId, scope, today) {
  const result = scope === 'all'
    ? await pool.query('DELETE FROM appointments WHERE shop_id = $1', [shopId])
    : await pool.query("DELETE FROM appointments WHERE shop_id = $1 AND (appointment_date < $2 OR status IN ('REJECTED', 'CANCELLED'))", [shopId, today]);
  return result.rowCount;
}

module.exports = { findBlocking, findByReference, findForCustomer, findAll, findById, create, updateStatus, remove };
