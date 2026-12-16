const barberModel = require('../models/barberModel');
const fail = require('../utils/fail');
const handle = require('../utils/handle');

function readName(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 100) throw fail(400, 'Enter the barber\'s name');
  return name;
}

const explain = (error) => { throw error.code === '23505' ? fail(400, 'A barber with this name already exists') : error; };

const listBarbers = handle(async (request, response) => response.json(await barberModel.findActive(request.shop.id)));
const listAllBarbers = handle(async (request, response) => response.json(await barberModel.findAll(request.shop.id)));

const createBarber = handle(async (request, response) => {
  response.status(201).json(await barberModel.create(request.shop.id, readName(request.body)).catch(explain));
});

const updateBarber = handle(async (request, response) => {
  const name = readName(request.body);
  if (typeof request.body.is_active !== 'boolean') throw fail(400, 'is_active is required');
  const barber = await barberModel.update(request.shop.id, request.params.id, name, request.body.is_active).catch(explain);
  if (!barber) throw fail(400, 'At least one barber must stay shown');
  response.json(barber);
});

module.exports = { listBarbers, listAllBarbers, createBarber, updateBarber };
