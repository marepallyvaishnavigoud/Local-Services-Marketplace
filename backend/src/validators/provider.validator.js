const { z } = require('zod');

const serviceAreasSchema = z.array(
  z.string().trim().min(1, 'Service areas cannot be empty').max(100),
).max(50).refine(
  (areas) => new Set(areas.map((area) => area.toLocaleLowerCase())).size === areas.length,
  'Service areas must be unique',
);

const priceSchema = z.number()
  .finite()
  .min(0, 'Indicative price cannot be negative')
  .max(9999999999.99, 'Indicative price is too large')
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7, 'Indicative price can have at most two decimal places')
  .nullable();

const profileFields = {
  business_name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(5000),
  service_areas: serviceAreasSchema,
  indicative_price: priceSchema,
  is_available: z.boolean(),
};

const createProfileSchema = z.object(profileFields).strict();
const updateProfileSchema = z.object(profileFields).partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  'At least one profile field is required',
);

const categoriesSchema = z.object({
  category_ids: z.array(z.string().uuid()).max(50)
    .refine((ids) => new Set(ids).size === ids.length, 'Category IDs must be unique'),
}).strict();

const availabilitySchema = z.object({ is_available: z.boolean() }).strict();

module.exports = {
  availabilitySchema,
  categoriesSchema,
  createProfileSchema,
  updateProfileSchema,
};
