const express = require('express');
const rateLimit = require('../middleware/rateLimit');
const shops = require('../controllers/shopController');
const appointments = require('../controllers/appointmentController');
const { listServices } = require('../controllers/serviceController');
const { listBarbers } = require('../controllers/barberController');
const { listBusinessHours } = require('../controllers/businessHoursController');
const { login } = require('../controllers/authController');

const router = express.Router();

router.post('/login', rateLimit(10, 15), login);
router.get('/shops/:slug', shops.loadShop, shops.getShop);
router.get('/shops/:slug/services', shops.loadShop, listServices);
router.get('/shops/:slug/barbers', shops.loadShop, listBarbers);
router.get('/shops/:slug/business-hours', shops.loadShop, listBusinessHours);
router.get('/shops/:slug/availability', shops.loadShop, appointments.getAvailability);
router.post('/shops/:slug/appointments', rateLimit(10, 15), shops.loadShop, appointments.createAppointment);
// Generous, because the customer's page asks again every 15 seconds.
router.post('/shops/:slug/track', rateLimit(200, 15), shops.loadShop, appointments.trackAppointments);

module.exports = router;
