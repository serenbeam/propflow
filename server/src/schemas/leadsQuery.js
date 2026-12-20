import { z } from 'zod';

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export const leadsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .refine((s) => !CONTROL_CHARS.test(s), 'Search contains invalid characters')
    .optional(),
  campaign_id: z.string().uuid().optional(),
  status: z.enum(['pending', 'processed', 'failed']).optional(),
});

export const leadIdSchema = z.object({
  id: z.string().uuid(),
});
