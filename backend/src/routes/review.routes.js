const express = require('express');
const reviewController = require('../controllers/review.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const router = express.Router();

router.use(authenticate);
router.post('/', requireRole('customer'), reviewController.submit);
router.get('/provider/:providerId/summary', reviewController.providerSummary);
router.get('/provider/:providerId', reviewController.providerReviews);

module.exports = router;
