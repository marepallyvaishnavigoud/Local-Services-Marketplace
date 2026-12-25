const { z } = require('zod');

const submitReviewSchema = z.object({
  requestId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional().default(''),
}).strict();

const providerReviewParamsSchema = z.object({
  providerId: z.string().uuid(),
}).strict();

const reviewPaginationSchema = z.object({
  page: z.string().regex(/^\d+$/).optional().transform((value) => value === undefined ? 1 : Number(value))
    .pipe(z.number().int().min(1).max(100000)),
  limit: z.string().regex(/^\d+$/).optional().transform((value) => value === undefined ? 20 : Number(value))
    .pipe(z.number().int().min(1).max(50)),
}).strict();

module.exports = { providerReviewParamsSchema, reviewPaginationSchema, submitReviewSchema };
