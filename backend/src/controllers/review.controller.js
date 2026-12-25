const reviewService = require('../services/review.service');
const {
  providerReviewParamsSchema,
  reviewPaginationSchema,
  submitReviewSchema,
} = require('../validators/review.validator');

function invalid(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Invalid review request',
    errors: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  });
}

function canViewProvider(req, res, providerId) {
  if (req.user.role === 'provider' && req.user.id !== providerId) {
    res.status(403).json({ success: false, message: 'Providers may only view their own reviews' });
    return false;
  }
  return true;
}

async function submit(req, res, next) {
  const parsed = submitReviewSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  try {
    const review = await reviewService.submitReview(req.user.id, parsed.data);
    return res.status(201).json({ success: true, review });
  } catch (error) {
    return next(error);
  }
}

async function providerReviews(req, res, next) {
  const params = providerReviewParamsSchema.safeParse(req.params);
  const query = reviewPaginationSchema.safeParse(req.query);
  if (!params.success) return invalid(res, params.error);
  if (!query.success) return invalid(res, query.error);
  if (!canViewProvider(req, res, params.data.providerId)) return undefined;
  try {
    const result = await reviewService.listProviderReviews(params.data.providerId, query.data);
    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

async function providerSummary(req, res, next) {
  const params = providerReviewParamsSchema.safeParse(req.params);
  if (!params.success) return invalid(res, params.error);
  if (!canViewProvider(req, res, params.data.providerId)) return undefined;
  try {
    const summary = await reviewService.getProviderSummary(params.data.providerId);
    return res.json({ success: true, summary });
  } catch (error) {
    return next(error);
  }
}

module.exports = { providerReviews, providerSummary, submit };
