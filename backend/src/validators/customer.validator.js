const { z } = require('zod');

const priceQuery = z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).transform(Number);
const pageSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(100000));
const limitSchema = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50));
const availabilitySchema = z.enum(['available', 'unavailable', 'all']).default('available');

const providerSearchSchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  category_id: z.string().uuid().optional(),
  location: z.string().trim().min(1).max(100).optional(),
  min_price: priceQuery.optional(),
  max_price: priceQuery.optional(),
  availability: availabilitySchema,
  page: pageSchema.optional().transform((value) => value ?? 1),
  limit: limitSchema.optional().transform((value) => value ?? 20),
}).strict().refine(
  (query) => query.min_price === undefined || query.max_price === undefined || query.min_price <= query.max_price,
  { path: ['max_price'], message: 'max_price must be greater than or equal to min_price' },
);

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

const createRequestSchema = z.object({
  provider_id: z.string().uuid(),
  category_id: z.string().uuid(),
  description: z.string().trim().min(10).max(3000),
  service_address: z.string().trim().min(5).max(500),
  requested_date: z.string().refine(validDate, 'requested_date must be a valid YYYY-MM-DD date'),
  preferred_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).nullable().optional(),
  additional_notes: z.string().trim().max(2000).optional().default(''),
}).strict();

const requestIdSchema = z.string().uuid();
const providerDetailQuerySchema = z.object({ availability: availabilitySchema }).strict();
const requestListQuerySchema = z.object({
  page: pageSchema.optional().transform((value) => value ?? 1),
  limit: limitSchema.optional().transform((value) => value ?? 20),
}).strict();

module.exports = {
  createRequestSchema,
  providerDetailQuerySchema,
  providerSearchSchema,
  requestIdSchema,
  requestListQuerySchema,
};
