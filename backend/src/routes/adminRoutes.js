const express = require('express');
const { requireOwner } = require('../middleware/authMiddleware');
const shops = require('../controllers/shopController');
const appointments = require('../controllers/appointmentController');
const services = require('../controllers/serviceController');
const barbers = require('../controllers/barberController');
const hours = require('../controllers/businessHoursController');

const router = express.Router();
// Everything below works only on the signed-in owner's shop.
router.use(requireOwner);

router.get('/shop', shops.getShop);
router.put('/shop', shops.updateShop);
router.get('/appointments', appointments.listAppointments);
router.post('/appointments/reset', appointments.resetAppointments);
router.get('/appointments/:id', appointments.getAppointment);
router.patch('/appointments/:id/status', appointments.updateStatus);
router.get('/services', services.listAllServices);
router.post('/services', services.createService);
router.put('/services/:id', services.updateService);
router.get('/barbers', barbers.listAllBarbers);
router.post('/barbers', barbers.createBarber);
router.put('/barbers/:id', barbers.updateBarber);
router.get('/business-hours', hours.listBusinessHours);
router.put('/business-hours', hours.updateBusinessHours);
router.get('/business-hours/dates', hours.listDateOverrides);
router.put('/business-hours/dates/:date', hours.saveDateOverride);
router.delete('/business-hours/dates/:date', hours.deleteDateOverride);

module.exports = router;
