const { z } = require('zod');

const requestIdSchema = z.string().uuid();
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}, 'Date must be a valid YYYY-MM-DD date');

const listRequestsSchema = z.object({
  status: z.enum(['pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'rejected']).optional(),
  category_id: z.string().uuid().optional(),
  requested_date: dateSchema.optional(),
  page: z.string().regex(/^\d+$/).optional().transform((value) => value === undefined ? 1 : Number(value))
    .pipe(z.number().int().min(1).max(100000)),
  limit: z.string().regex(/^\d+$/).optional().transform((value) => value === undefined ? 20 : Number(value))
    .pipe(z.number().int().min(1).max(50)),
}).strict();

const emptyBodySchema = z.object({}).strict().optional().default({});
const rejectBodySchema = z.object({ reason: z.string().trim().min(1).max(1000).optional() }).strict().optional().default({});
const progressBodySchema = z.object({ status: z.enum(['in_progress', 'completed']) }).strict();

module.exports = {
  emptyBodySchema,
  listRequestsSchema,
  progressBodySchema,
  rejectBodySchema,
  requestIdSchema,
};
