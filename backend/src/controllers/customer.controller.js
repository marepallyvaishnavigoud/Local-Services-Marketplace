const customerService = require('../services/customer.service');
const {
  createRequestSchema,
  providerDetailQuerySchema,
  providerSearchSchema,
  requestIdSchema,
  requestListQuerySchema,
} = require('../validators/customer.validator');

function invalid(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Invalid request data',
    errors: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  });
}

async function categories(req, res, next) {
  try {
    const result = await customerService.listCategories();
    return res.json({ success: true, categories: result });
  } catch (error) {
    return next(error);
  }
}

async function providers(req, res, next) {
  const parsed = providerSearchSchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  try {
    const result = await customerService.searchProviders(parsed.data);
    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

async function provider(req, res, next) {
  const id = requestIdSchema.safeParse(req.params.providerId);
  const query = providerDetailQuerySchema.safeParse(req.query);
  if (!id.success) return invalid(res, id.error);
  if (!query.success) return invalid(res, query.error);
  try {
    const result = await customerService.getProvider(id.data, query.data.availability);
    if (!result) return res.status(404).json({ success: false, message: 'Provider not found' });
    return res.json({ success: true, provider: result });
  } catch (error) {
    return next(error);
  }
}

async function createRequest(req, res, next) {
  const parsed = createRequestSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  try {
    const request = await customerService.createRequest(req.user.id, parsed.data);
    return res.status(201).json({ success: true, request });
  } catch (error) {
    return next(error);
  }
}

async function myRequests(req, res, next) {
  const parsed = requestListQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  try {
    const result = await customerService.listMyRequests(req.user.id, parsed.data);
    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

async function requestById(req, res, next) {
  const id = requestIdSchema.safeParse(req.params.requestId);
  if (!id.success) return invalid(res, id.error);
  try {
    const request = await customerService.getRequest(req.user.id, id.data);
    if (!request) return res.status(404).json({ success: false, message: 'Service request not found' });
    return res.json({ success: true, request });
  } catch (error) {
    return next(error);
  }
}

async function cancelRequest(req, res, next) {
  const id = requestIdSchema.safeParse(req.params.requestId);
  if (!id.success) return invalid(res, id.error);
  try {
    const request = await customerService.cancelRequest(req.user.id, id.data);
    return res.json({ success: true, request });
  } catch (error) {
    return next(error);
  }
}

module.exports = { cancelRequest, categories, createRequest, myRequests, provider, providers, requestById };
