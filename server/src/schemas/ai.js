import { z } from 'zod';

export const generateCaptionSchema = z.object({
  campaign_id: z.string().uuid(),
  key_information: z.string().trim().max(2000).optional(),
});
