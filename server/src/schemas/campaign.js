import { z } from 'zod';

const priceInput = z
  .union([
    z.number().finite().nonnegative(),
    z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/),
  ])
  .transform((v) => (typeof v === 'number' ? v : Number(v)));

export const campaignCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  property_name: z.string().trim().min(1).max(200),
  property_description: z.string().trim().min(1).max(5000),
  price: priceInput,
  currency: z.enum(['IDR', 'USD']),
  location: z.string().trim().min(1).max(200),
  image_url: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith('https:'), 'image_url must start with https:'),
});

export const campaignUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    property_name: z.string().trim().min(1).max(200).optional(),
    property_description: z.string().trim().min(1).max(5000).optional(),
    price: priceInput.optional(),
    currency: z.enum(['IDR', 'USD']).optional(),
    location: z.string().trim().min(1).max(200).optional(),
    image_url: z
      .string()
      .trim()
      .url()
      .refine((u) => u.startsWith('https:'), 'image_url must start with https:')
      .optional(),
    status: z.enum(['active', 'inactive']).optional(),
    generated_caption: z.string().max(20000).nullable().optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field is required',
  });

export const campaignIdSchema = z.object({
  id: z.string().uuid(),
});
