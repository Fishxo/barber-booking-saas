// Checks that no shop can see or change another's data. Runs on a throwaway database that it
// creates and deletes itself: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const base = process.env.DATABASE_URL.slice(0, process.env.DATABASE_URL.lastIndexOf('/'));
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(base)) throw new Error('The tests only run against a database on this computer.');
const name = `barbershop_saas_test_${process.pid}`;
process.env.DATABASE_URL = `${base}/${name}`;
process.env.JWT_SECRET = 'test-secret';

const admin = async (sql) => {
  const client = new Client({ connectionString: `${base}/postgres` });
  await client.connect();
  await client.query(sql);
  await client.end();
};

let server;
let pool;
let url;
let visitor = 0;

// Every call comes from a new visitor unless told otherwise, so the attempt limits stay out of the way.
async function call(method, route, { body, token, ip } = {}) {
  visitor += 1;
  const response = await fetch(url + route, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': ip || `10.0.${Math.floor(visitor / 250)}.${visitor % 250}`,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}

const platformToken = async () => (await call('POST', '/login', { body: { username: 'platform', password: 'Platform123!' } })).data.token;

const newShop = async (slug, token) => call('POST', '/platform/shops', {
  token: token ?? await platformToken(),
  body: { shopName: `${slug} shop`, slug, ownerName: `${slug} owner`, username: `${slug}owner`, password: 'password123', phone: '0911000000' },
});

const tomorrowOrMonday = () => {
  const day = new Date(Date.now() + 86400000);
  if (day.getDay() === 0) day.setDate(day.getDate() + 1);
  return day.toLocaleDateString('en-CA');
};

const shop = {};
const date = tomorrowOrMonday();

test.before(async () => {
  await admin(`CREATE DATABASE ${name}`);
  pool = require('../src/config/database');
  await pool.query(fs.readFileSync(path.join(__dirname, '..', 'migrations', '001_initial_schema.sql'), 'utf8'));
  const bcrypt = require('bcrypt');
  await pool.query("INSERT INTO admins (name, username, password_hash) VALUES ('P', 'platform', $1)", [await bcrypt.hash('Platform123!', 4)]);
  server = require('../src/app').listen(0);
  url = `http://localhost:${server.address().port}/api`;

  for (const slug of ['alpha', 'bravo']) {
    assert.equal((await newShop(slug)).status, 201);
    const { token } = (await call('POST', '/login', { body: { username: `${slug}owner`, password: 'password123' } })).data;
    const services = (await call('GET', `/shops/${slug}/services`)).data;
    const barbers = (await call('GET', `/shops/${slug}/barbers`)).data;
    shop[slug] = { slug, token, serviceId: services[0].id, barberId: barbers[0].id };
  }
  for (const [slug, phone] of [['alpha', '0911111111'], ['bravo', '0922222222']]) {
    const { serviceId, barberId } = shop[slug];
    const booked = await call('POST', `/shops/${slug}/appointments`, {
      body: { serviceId, barberId, appointmentDate: date, startTime: '10:00', customerName: `${slug} customer`, customerPhone: phone },
    });
    assert.equal(booked.status, 201, JSON.stringify(booked.data));
    shop[slug].booking = booked.data;
    shop[slug].appointmentId = (await call('GET', '/admin/appointments', { token: shop[slug].token })).data[0].id;
  }
});

test.after(async () => {
  server?.close();
  await pool?.end();
  await admin(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
});

test('nobody can list the shops without the platform login', async () => {
  assert.equal((await call('GET', '/shops')).status, 404);
  assert.equal((await call('GET', '/platform/shops')).status, 401);
  assert.deepEqual(Object.keys((await call('GET', '/shops/alpha')).data).sort(), ['address', 'name', 'phone', 'slug']);
});

test('each owner sees only their own bookings, and each line starts at 1', async () => {
  for (const slug of ['alpha', 'bravo']) {
    const { data } = await call('GET', '/admin/appointments', { token: shop[slug].token });
    assert.deepEqual(data.map((item) => item.customer_name), [`${slug} customer`]);
    assert.equal(data[0].queue_number, 1);
  }
});

test('an owner cannot read or change another shop by its ids', async () => {
  const { token } = shop.alpha;
  const { appointmentId, serviceId, barberId } = shop.bravo;
  assert.equal((await call('GET', `/admin/appointments/${appointmentId}`, { token })).status, 404);
  assert.equal((await call('PATCH', `/admin/appointments/${appointmentId}/status`, { token, body: { status: 'REJECTED' } })).status, 404);
  assert.equal((await call('PUT', `/admin/services/${serviceId}`, { token, body: { name: 'Taken', price: 1, duration_minutes: 30, is_active: false } })).status, 404);
  assert.equal((await call('PUT', `/admin/barbers/${barberId}`, { token, body: { name: 'Taken', is_active: true } })).status, 400);
  assert.equal((await call('GET', `/shops/bravo/barbers`)).data[0].name, 'bravo owner');
});

test('a booking cannot use another shop\'s service or barber', async () => {
  const body = { appointmentDate: date, startTime: '14:00', customerName: 'x', customerPhone: '0933333333' };
  const service = await call('POST', '/shops/alpha/appointments', { body: { ...body, serviceId: shop.bravo.serviceId, barberId: shop.alpha.barberId } });
  const barber = await call('POST', '/shops/alpha/appointments', { body: { ...body, serviceId: shop.alpha.serviceId, barberId: shop.bravo.barberId } });
  assert.equal(service.status, 404);
  assert.equal(barber.status, 404);
});

test('closing and clearing affect one shop only', async () => {
  const { token } = shop.alpha;
  await call('PUT', `/admin/business-hours/dates/${date}`, { token, body: { is_closed: true } });
  const slots = async (slug) => (await call('GET', `/shops/${slug}/availability?serviceId=${shop[slug].serviceId}&date=${date}`)).data.availableSlots.length;
  assert.equal(await slots('alpha'), 0);
  assert.ok(await slots('bravo') > 0);
  await call('POST', '/admin/appointments/reset', { token, body: { scope: 'all', confirm: 'RESET' } });
  assert.equal((await call('GET', '/admin/appointments', { token: shop.bravo.token })).data.length, 1);
});

test('looking up bookings needs the phone number and a reference from the same shop', async () => {
  const { customer_phone: phone, booking_reference: reference } = shop.bravo.booking;
  assert.equal((await call('POST', '/shops/bravo/track', { body: { phone, reference } })).status, 200);
  assert.equal((await call('POST', '/shops/bravo/track', { body: { phone, reference: 'BS-0000000000' } })).status, 404);
  assert.equal((await call('POST', '/shops/alpha/track', { body: { phone, reference } })).status, 404);
});

test('two people cannot take one barber at the same time', async () => {
  const { serviceId, barberId } = shop.bravo;
  const book = (phone) => call('POST', '/shops/bravo/appointments', {
    body: { serviceId, barberId, appointmentDate: date, startTime: '15:00', customerName: 'x', customerPhone: phone },
  });
  const results = await Promise.all([book('0944444444'), book('0955555555')]);
  assert.deepEqual(results.map((item) => item.status).sort(), [201, 409]);
});

test('owner and platform pages refuse each other and strangers', async () => {
  const platform = (await call('POST', '/login', { body: { username: 'platform', password: 'Platform123!' } })).data.token;
  assert.equal((await call('GET', '/admin/appointments')).status, 401);
  assert.equal((await call('GET', '/platform/shops', { token: shop.alpha.token })).status, 403);
  assert.equal((await call('GET', '/admin/appointments', { token: platform })).status, 403);
  const list = (await call('GET', '/platform/shops', { token: platform })).data;
  assert.equal(list.length, 2);
  assert.ok(!JSON.stringify(list).includes('customer'));
});

test('a switched-off shop disappears and its owner is locked out', async () => {
  const platform = (await call('POST', '/login', { body: { username: 'platform', password: 'Platform123!' } })).data.token;
  const id = (await call('GET', '/platform/shops', { token: platform })).data.find((item) => item.slug === 'alpha').id;
  await call('PATCH', `/platform/shops/${id}`, { token: platform, body: { is_active: false } });
  assert.equal((await call('GET', '/shops/bravo')).status, 200);
  assert.equal((await call('GET', '/shops/alpha')).status, 404);
  assert.equal((await call('GET', '/admin/appointments', { token: shop.alpha.token })).status, 403);
  assert.equal((await call('POST', '/login', { body: { username: 'alphaowner', password: 'password123' } })).status, 403);
});

test('only the platform owner can create a shop', async () => {
  assert.equal((await newShop('charlie', '')).status, 401);
  assert.equal((await newShop('charlie', shop.bravo.token)).status, 403);
  assert.equal((await call('POST', '/signup', { body: {} })).status, 404);
  assert.equal((await newShop('bravo')).data.message, 'That link is already taken');
  assert.equal((await newShop('admin')).status, 400);
});

test('repeated wrong passwords are stopped', async () => {
  let last;
  for (let i = 0; i < 11; i += 1) last = await call('POST', '/login', { ip: '10.9.9.9', body: { username: 'bravoowner', password: 'wrong' } });
  assert.equal(last.status, 429);
});
