const appointmentModel = require('../models/appointmentModel');
const appointmentService = require('../services/appointmentService');
const fail = require('../utils/fail');
const handle = require('../utils/handle');

const getAvailability = handle(async (request, response) => {
  const availableSlots = await appointmentService.getAvailability(request.shop.id, request.query);
  response.json({ date: request.query.date, availableSlots });
});

const createAppointment = handle(async (request, response) => {
  response.status(201).json(await appointmentService.createBooking(request.shop.id, request.body));
});

const trackAppointments = handle(async (request, response) => {
  const phone = String(request.body?.phone || '').trim();
  const reference = String(request.body?.reference || '').trim().toUpperCase();
  const found = await appointmentModel.findForCustomer(request.shop.id, phone, reference);
  if (!found.length) throw fail(404, 'No booking matches that phone number and reference');
  response.json(found);
});

const listAppointments = handle(async (request, response) => response.json(await appointmentModel.findAll(request.shop.id)));

const getAppointment = handle(async (request, response) => {
  const appointment = await appointmentModel.findById(request.shop.id, request.params.id);
  if (!appointment) throw fail(404, 'Appointment not found');
  response.json(appointment);
});

const updateStatus = handle(async (request, response) => {
  const { status } = request.body || {};
  if (!['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED'].includes(status)) throw fail(400, 'Invalid appointment status');
  const appointment = await appointmentModel.updateStatus(request.shop.id, request.params.id, status);
  if (!appointment) throw fail(404, 'Appointment not found');
  response.json(appointment);
});

const resetAppointments = handle(async (request, response) => {
  const { scope, confirm } = request.body || {};
  if (!['history', 'all'].includes(scope) || confirm !== 'RESET') throw fail(400, 'Type RESET to confirm');
  // The server's own date, so a wrong date from the browser cannot widen what gets deleted.
  const deleted = await appointmentModel.remove(request.shop.id, scope, new Date().toLocaleDateString('en-CA'));
  response.json({ deleted });
});

module.exports = { getAvailability, createAppointment, trackAppointments, listAppointments, getAppointment, updateStatus, resetAppointments };
