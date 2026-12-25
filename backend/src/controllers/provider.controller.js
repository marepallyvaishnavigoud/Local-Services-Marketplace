const providerService = require('../services/provider.service');
const providerRequestService = require('../services/providerRequest.service');
const {
  availabilitySchema,
  categoriesSchema,
  createProfileSchema,
  updateProfileSchema,
} = require('../validators/provider.validator');
const {
  emptyBodySchema,
  listRequestsSchema,
  progressBodySchema,
  rejectBodySchema,
  requestIdSchema,
} = require('../validators/providerRequest.validator');

function invalidBody(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Invalid request body',
    errors: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  });
}

async function createProfile(req, res, next) {
  const parsed = createProfileSchema.safeParse(req.body);
  if (!parsed.success) return invalidBody(res, parsed.error);
  try {
    const profile = await providerService.createOrCompleteProfile(req.user.id, parsed.data);
    return res.status(200).json({ success: true, profile });
  } catch (error) {
    return next(error);
  }
}

async function getProfile(req, res, next) {
  try {
    const profile = await providerService.getProfile(req.user.id);
    if (!profile) return res.status(404).json({ success: false, message: 'Provider profile not found' });
    return res.json({ success: true, profile });
  } catch (error) {
    return next(error);
  }
}

async function updateProfile(req, res, next) {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) return invalidBody(res, parsed.error);
  try {
    const profile = await providerService.updateProfile(req.user.id, parsed.data);
    return res.json({ success: true, profile });
  } catch (error) {
    return next(error);
  }
}

async function getCategories(req, res, next) {
  try {
    const categories = await providerService.listCategories(req.user.id);
    const selectedCategoryIds = categories.filter((category) => category.selected).map((category) => category.id);
    return res.json({ success: true, categories, selected_category_ids: selectedCategoryIds });
  } catch (error) {
    return next(error);
  }
}

async function updateCategories(req, res, next) {
  const parsed = categoriesSchema.safeParse(req.body);
  if (!parsed.success) return invalidBody(res, parsed.error);
  try {
    const categories = await providerService.replaceCategories(req.user.id, parsed.data.category_ids);
    return res.json({ success: true, categories });
  } catch (error) {
    return next(error);
  }
}

async function updateAvailability(req, res, next) {
  const parsed = availabilitySchema.safeParse(req.body);
  if (!parsed.success) return invalidBody(res, parsed.error);
  try {
    const profile = await providerService.updateAvailability(req.user.id, parsed.data.is_available);
    return res.json({ success: true, is_available: profile.is_available });
  } catch (error) {
    return next(error);
  }
}

async function dashboard(req, res, next) {
  try {
    const data = await providerService.getDashboard(req.user.id);
    return res.json({ success: true, ...data });
  } catch (error) {
    return next(error);
  }
}

function invalidRequest(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Invalid request data',
    errors: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  });
}

async function requests(req, res, next) {
  const parsed = listRequestsSchema.safeParse(req.query);
  if (!parsed.success) return invalidRequest(res, parsed.error);
  try {
    const result = await providerRequestService.listRequests(req.user.id, parsed.data);
    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

async function requestById(req, res, next) {
  const parsed = requestIdSchema.safeParse(req.params.requestId);
  if (!parsed.success) return invalidRequest(res, parsed.error);
  try {
    const request = await providerRequestService.getRequest(req.user.id, parsed.data);
    if (!request) return res.status(404).json({ success: false, message: 'Service request not found' });
    return res.json({ success: true, request });
  } catch (error) {
    return next(error);
  }
}

async function acceptRequest(req, res, next) {
  const id = requestIdSchema.safeParse(req.params.requestId);
  const body = emptyBodySchema.safeParse(req.body);
  if (!id.success) return invalidRequest(res, id.error);
  if (!body.success) return invalidRequest(res, body.error);
  try {
    const request = await providerRequestService.transitionRequest(req.user.id, id.data, 'accepted');
    return res.json({ success: true, request });
  } catch (error) {
    return next(error);
  }
}

async function rejectRequest(req, res, next) {
  const id = requestIdSchema.safeParse(req.params.requestId);
  const body = rejectBodySchema.safeParse(req.body);
  if (!id.success) return invalidRequest(res, id.error);
  if (!body.success) return invalidRequest(res, body.error);
  try {
    const request = await providerRequestService.transitionRequest(req.user.id, id.data, 'rejected', body.data.reason || null);
    return res.json({ success: true, request });
  } catch (error) {
    return next(error);
  }
}

async function updateRequestStatus(req, res, next) {
  const id = requestIdSchema.safeParse(req.params.requestId);
  const body = progressBodySchema.safeParse(req.body);
  if (!id.success) return invalidRequest(res, id.error);
  if (!body.success) return invalidRequest(res, body.error);
  try {
    const request = await providerRequestService.transitionRequest(req.user.id, id.data, body.data.status);
    return res.json({ success: true, request });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createProfile,
  dashboard,
  getCategories,
  getProfile,
  acceptRequest,
  rejectRequest,
  requestById,
  requests,
  updateRequestStatus,
  updateAvailability,
  updateCategories,
  updateProfile,
};
