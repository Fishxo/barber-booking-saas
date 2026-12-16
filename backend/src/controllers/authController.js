const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const adminModel = require('../models/adminModel');
const shopModel = require('../models/shopModel');
const { PHONE_PATTERN, PHONE_MESSAGE } = require('../utils/phone');
const fail = require('../utils/fail');
const handle = require('../utils/handle');

// Words that are pages of the site itself, so no shop may take them as its link.
const RESERVED = ['admin', 'api', 'assets', 'login', 'platform', 'shops', 'signup'];

function sign(admin, shop) {
  const role = shop ? 'owner' : 'platform';
  const token = jwt.sign({ sub: admin.id, role, shopId: shop?.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  return { token, role, slug: shop?.slug };
}

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Only the platform owner creates shops; the shop's owner is given the username and password.
const createShop = handle(async (request, response) => {
  const body = request.body || {};
  const shop = {
    shopName: text(body.shopName),
    slug: text(body.slug).toLowerCase(),
    phone: text(body.phone),
    address: text(body.address),
    ownerName: text(body.ownerName),
    username: text(body.username).toLowerCase(),
  };
  const password = typeof body.password === 'string' ? body.password : '';

  if (!shop.shopName || shop.shopName.length > 100) throw fail(400, 'Enter the shop name');
  if (!shop.ownerName || shop.ownerName.length > 100) throw fail(400, 'Enter your name');
  if (shop.address.length > 200) throw fail(400, 'The address is too long');
  if (!/^(?=.{3,40}$)[a-z0-9]+(-[a-z0-9]+)*$/.test(shop.slug) || RESERVED.includes(shop.slug)) {
    throw fail(400, 'Choose a link of 3 to 40 letters, numbers or dashes');
  }
  if (!PHONE_PATTERN.test(shop.phone)) throw fail(400, PHONE_MESSAGE);
  if (!/^[a-z0-9._-]{3,50}$/.test(shop.username)) throw fail(400, 'Choose a username of 3 or more letters or numbers');
  if (password.length < 8 || password.length > 72) throw fail(400, 'The password needs 8 to 72 characters');

  try {
    const created = await shopModel.createWithOwner({ ...shop, passwordHash: await bcrypt.hash(password, 12) });
    response.status(201).json({ slug: created.shop.slug, username: shop.username });
  } catch (error) {
    if (error.code !== '23505') throw error;
    throw fail(400, error.constraint?.startsWith('shops') ? 'That link is already taken' : 'That username is already taken');
  }
});

const login = handle(async (request, response) => {
  const username = text(request.body?.username).toLowerCase();
  const password = request.body?.password;
  const admin = username && await adminModel.findByUsername(username);
  if (!admin || typeof password !== 'string' || !(await bcrypt.compare(password, admin.password_hash))) {
    throw fail(401, 'Invalid username or password');
  }
  const shop = admin.shop_id ? await shopModel.findById(admin.shop_id) : null;
  if (shop && !shop.is_active) throw fail(403, 'This shop has been switched off');
  response.json(sign(admin, shop));
});

module.exports = { createShop, login };
