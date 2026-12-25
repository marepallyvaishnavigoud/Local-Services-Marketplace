const express = require('express');
const customerController = require('../controllers/customer.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.use(authenticate, requireRole('customer'));
router.get('/categories', customerController.categories);
router.get('/providers', customerController.providers);
router.get('/providers/:providerId', customerController.provider);

module.exports = router;
