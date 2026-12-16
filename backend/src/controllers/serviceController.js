const serviceModel = require('../models/serviceModel');
const fail = require('../utils/fail');
const handle = require('../utils/handle');

function read(body) {
  const service = {
    name: String(body?.name || '').trim(),
    description: String(body?.description || '').trim() || null,
    price: Number(body?.price),
    duration_minutes: Number(body?.duration_minutes),
    is_active: body?.is_active ?? true,
  };
  if (!service.name || service.name.length > 100 || !Number.isFinite(service.price) || service.price < 0 || service.price > 99999999
    || !Number.isInteger(service.duration_minutes) || service.duration_minutes <= 0 || service.duration_minutes > 480
    || typeof service.is_active !== 'boolean') {
    throw fail(400, 'Enter a name, a price and the length in minutes');
  }
  return service;
}

const explain = (error) => { throw error.code === '23505' ? fail(400, 'A service with this name already exists') : error; };

const listServices = handle(async (request, response) => response.json(await serviceModel.findActive(request.shop.id)));
const listAllServices = handle(async (request, response) => response.json(await serviceModel.findAll(request.shop.id)));

const createService = handle(async (request, response) => {
  response.status(201).json(await serviceModel.create(request.shop.id, read(request.body)).catch(explain));
});

const updateService = handle(async (request, response) => {
  const service = await serviceModel.update(request.shop.id, request.params.id, read(request.body)).catch(explain);
  if (!service) throw fail(404, 'Service not found');
  response.json(service);
});

module.exports = { listServices, listAllServices, createService, updateService };
