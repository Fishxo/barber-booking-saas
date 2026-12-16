const express = require('express');
const { requirePlatform } = require('../middleware/authMiddleware');
const { listAll, setActive } = require('../controllers/shopController');

const { createShop } = require('../controllers/authController');

const router = express.Router();
router.use(requirePlatform);
router.get('/shops', listAll);
router.post('/shops', createShop);
router.patch('/shops/:id', setActive);

module.exports = router;
