const jwt = require('jsonwebtoken');
const shopModel = require('../models/shopModel');
const fail = require('../utils/fail');
const handle = require('../utils/handle');

function readToken(request) {
  const header = request.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw fail(401, 'Authentication required');
  try {
    return jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    throw fail(401, 'Invalid or expired authentication token');
  }
}

// The shop always comes from the signed token, never from anything the caller sends.
const requireOwner = handle(async (request, response, next) => {
  const { role, shopId } = readToken(request);
  if (role !== 'owner') throw fail(403, 'This page is for shop owners');
  const shop = await shopModel.findById(shopId);
  if (!shop?.is_active) throw fail(403, 'This shop has been switched off');
  request.shop = shop;
  next();
});

const requirePlatform = handle(async (request, response, next) => {
  if (readToken(request).role !== 'platform') throw fail(403, 'This page is for the platform owner');
  next();
});

module.exports = { requireOwner, requirePlatform };
