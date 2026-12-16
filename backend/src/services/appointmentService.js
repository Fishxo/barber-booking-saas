const appointmentModel = require('../models/appointmentModel');
const serviceModel = require('../models/serviceModel');
const barberModel = require('../models/barberModel');
const businessHoursModel = require('../models/businessHoursModel');
const { generateBookingReference } = require('../utils/generateBookingReference');
const { PHONE_PATTERN, PHONE_MESSAGE } = require('../utils/phone');
const fail = require('../utils/fail');

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours * 60) + minutes;
}

function toTime(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00`;
}

const overlaps = (start, end, item) => start < toMinutes(item.end_time) && end > toMinutes(item.start_time);

const isDate = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toJSON()?.startsWith(date);

// A date the shop set wins over its weekly hours.
async function findHours(shopId, date) {
  return await businessHoursModel.findOverride(shopId, date)
    || businessHoursModel.findByDay(shopId, new Date(`${date}T00:00:00Z`).getUTCDay());
}

async function findService(shopId, serviceId) {
  const service = serviceId && await serviceModel.findById(shopId, serviceId);
  if (!service?.is_active) throw fail(404, 'Active service not found');
  return service;
}

// With no choice given, the first barber takes it.
async function findBarber(shopId, barberId) {
  const barbers = await barberModel.findActive(shopId);
  const barber = barberId ? barbers.find((item) => item.id === barberId) : barbers[0];
  if (!barber) throw fail(404, 'That barber is not available');
  return barber;
}

async function getAvailability(shopId, { serviceId, date, barberId }) {
  const service = await findService(shopId, serviceId);
  if (!isDate(date)) throw fail(400, 'Invalid appointment date');
  const barber = await findBarber(shopId, barberId);

  const hours = await findHours(shopId, date);
  if (!hours || hours.is_closed) return [];

  const blocking = await appointmentModel.findBlocking(barber.id, date);
  const duration = Number(service.duration_minutes);
  const slots = [];
  for (let start = toMinutes(hours.opening_time); start + duration <= toMinutes(hours.closing_time); start += 30) {
    const end = start + duration;
    if (blocking.some((item) => overlaps(start, end, item))) continue;
    if (new Date(`${date}T${toTime(start)}`) <= new Date()) continue;
    slots.push({ start_time: toTime(start), end_time: toTime(end) });
  }
  return slots;
}

async function createBooking(shopId, body) {
  const { serviceId, barberId, appointmentDate, startTime, customerName, customerPhone } = body || {};
  const name = String(customerName || '').trim();
  const phone = String(customerPhone || '').trim();
  const date = String(appointmentDate || '');
  const time = String(startTime || '');

  if (!name || name.length > 100) throw fail(400, 'Enter your name');
  if (!PHONE_PATTERN.test(phone)) throw fail(400, PHONE_MESSAGE);

  const service = await findService(shopId, serviceId);
  const barber = await findBarber(shopId, barberId);
  if (!isDate(date)) throw fail(400, 'Invalid appointment date');
  if (!/^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(time)) throw fail(400, 'Enter a valid time');

  const hours = await findHours(shopId, date);
  if (!hours || hours.is_closed) throw fail(400, 'The shop is closed on that date');

  const start = toMinutes(time);
  const end = start + Number(service.duration_minutes);
  if (start < toMinutes(hours.opening_time) || end > toMinutes(hours.closing_time)) {
    throw fail(400, `Choose a time between ${hours.opening_time.slice(0, 5)} and ${hours.closing_time.slice(0, 5)} that finishes before closing`);
  }
  if (new Date(`${date}T${toTime(start)}`) <= new Date()) throw fail(400, 'That time has already passed');

  const blocking = await appointmentModel.findBlocking(barber.id, date);
  if (blocking.some((item) => overlaps(start, end, item))) throw fail(409, 'The selected appointment time is no longer available');

  const created = await appointmentModel.create({
    shop_id: shopId,
    customer_name: name,
    customer_phone: phone,
    service_id: service.id,
    barber_id: barber.id,
    appointment_date: date,
    start_time: toTime(start),
    end_time: toTime(end),
    booking_reference: generateBookingReference(),
  });
  return appointmentModel.findByReference(created.booking_reference);
}

module.exports = { getAvailability, createBooking, isDate };
