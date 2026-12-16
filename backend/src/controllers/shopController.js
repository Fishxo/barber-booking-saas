const shopModel = require('../models/shopModel');
const { PHONE_PATTERN, PHONE_MESSAGE } = require('../utils/phone');
const fail = require('../utils/fail');
const handle = require('../utils/handle');

// Finds the shop named in the address, for the public pages.
const loadShop = handle(async (request, response, next) => {
  const shop = await shopModel.findBySlug(request.params.slug);
  if (!shop?.is_active) throw fail(404, 'Shop not found');
  request.shop = shop;
  next();
});

const publicView = ({ slug, name, phone, address }) => ({ slug, name, phone, address });

const getShop = handle(async (request, response) => response.json(publicView(request.shop)));

const updateShop = handle(async (request, response) => {
  const { name, phone, address } = request.body || {};
  const next = { name: String(name || '').trim(), phone: String(phone || '').trim(), address: String(address || '').trim() };
  if (!next.name || next.name.length > 100) throw fail(400, 'Enter the shop name');
  if (next.address.length > 200) throw fail(400, 'The address is too long');
  if (!PHONE_PATTERN.test(next.phone)) throw fail(400, PHONE_MESSAGE);
  response.json(publicView(await shopModel.update(request.shop.id, next)));
});

const listAll = handle(async (request, response) => response.json(await shopModel.findAllWithCounts()));

const setActive = handle(async (request, response) => {
  if (typeof request.body?.is_active !== 'boolean') throw fail(400, 'is_active is required');
  const shop = await shopModel.setActive(request.params.id, request.body.is_active);
  if (!shop) throw fail(404, 'Shop not found');
  response.json(shop);
});

module.exports = { loadShop, getShop, updateShop, listAll, setActive };
