const { z } = require('zod');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password is too long');

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('A valid email is required').max(254).transform((value) => value.toLowerCase()),
  password: passwordSchema,
  role: z.enum(['customer', 'provider']),
}).strict();

const loginSchema = z.object({
  email: z.string().trim().email('A valid email is required').max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Password is required').max(72),
}).strict();

module.exports = { loginSchema, registerSchema };
