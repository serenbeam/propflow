import { z } from 'zod';

// D-22 / C-2: digit-only, starts with 62, 8–15 digits total, no auto-conversion.
export const phoneSchema = z
  .string()
  .regex(/^62[0-9]{6,13}$/, 'Phone must be 8-15 digits starting with 62');

export const publicLeadCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  phone: phoneSchema,
  email: z.union([z.string().trim().email().max(254), z.literal('')]).optional(),
  message: z.union([z.string().trim().max(2000), z.literal('')]).optional(),
});

export const publicCampaignSlugSchema = z.object({
  slug: z.string().min(1).max(200),
});
