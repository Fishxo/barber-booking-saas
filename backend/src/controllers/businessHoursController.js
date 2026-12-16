const businessHoursModel = require('../models/businessHoursModel');
const { isDate } = require('../services/appointmentService');
const fail = require('../utils/fail');
const handle = require('../utils/handle');

const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(value || '');
const validHours = (item) => typeof item?.is_closed === 'boolean'
  && (item.is_closed || (isTime(item.opening_time) && isTime(item.closing_time) && item.opening_time < item.closing_time));

const listBusinessHours = handle(async (request, response) => response.json(await businessHoursModel.findAll(request.shop.id)));

const updateBusinessHours = handle(async (request, response) => {
  const week = request.body;
  const days = new Set(Array.isArray(week) ? week.map((item) => item?.day_of_week) : []);
  if (!Array.isArray(week) || week.length !== 7 || ![0, 1, 2, 3, 4, 5, 6].every((day) => days.has(day)) || !week.every(validHours)) {
    throw fail(400, 'Choose closed, or an opening time earlier than the closing time');
  }
  response.json(await businessHoursModel.update(request.shop.id, week));
});

function requireDate(date) {
  if (!isDate(date)) throw fail(400, 'Date must be a real day in YYYY-MM-DD form');
}

const listDateOverrides = handle(async (request, response) => {
  response.json(await businessHoursModel.findOverridesFrom(request.shop.id, new Date().toLocaleDateString('en-CA')));
});

const saveDateOverride = handle(async (request, response) => {
  requireDate(request.params.date);
  if (!validHours(request.body)) throw fail(400, 'Choose closed, or an opening time earlier than the closing time');
  response.json(await businessHoursModel.saveOverride(request.shop.id, request.params.date, request.body));
});

const deleteDateOverride = handle(async (request, response) => {
  requireDate(request.params.date);
  await businessHoursModel.removeOverride(request.shop.id, request.params.date);
  response.status(204).end();
});

module.exports = { listBusinessHours, updateBusinessHours, listDateOverrides, saveDateOverride, deleteDateOverride };
