const express = require('express');
const providerController = require('../controllers/provider.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.use(authenticate, requireRole('provider'));
router.post('/profile', providerController.createProfile);
router.get('/profile', providerController.getProfile);
router.put('/profile', providerController.updateProfile);
router.get('/categories', providerController.getCategories);
router.put('/categories', providerController.updateCategories);
router.put('/availability', providerController.updateAvailability);
router.get('/dashboard', providerController.dashboard);
router.get('/requests', providerController.requests);
router.get('/requests/:requestId', providerController.requestById);
router.patch('/requests/:requestId/accept', providerController.acceptRequest);
router.patch('/requests/:requestId/reject', providerController.rejectRequest);
router.patch('/requests/:requestId/status', providerController.updateRequestStatus);

module.exports = router;
