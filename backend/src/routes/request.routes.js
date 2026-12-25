const express = require('express');
const customerController = require('../controllers/customer.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.use(authenticate, requireRole('customer'));
router.post('/', customerController.createRequest);
router.get('/my-requests', customerController.myRequests);
router.get('/:requestId', customerController.requestById);
router.delete('/:requestId', customerController.cancelRequest);

module.exports = router;
