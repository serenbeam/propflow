import { z } from 'zod';

export const internalCallbackSchema = z
  .object({
    lead_id: z.string().uuid(),
    status: z.enum(['processed', 'failed']),
    follow_up_message: z.string().min(1).max(4000).optional(),
    error_code: z.string().max(100).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'processed' && !data.follow_up_message) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['follow_up_message'],
        message: 'follow_up_message is required when status is processed',
      });
    }
  });
