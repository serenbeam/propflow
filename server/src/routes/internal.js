import { Router } from 'express';
import { requireInternalSecret } from '../middleware/internalSecret.js';
import { validate } from '../middleware/validate.js';
import { internalCallbackSchema } from '../schemas/internal.js';
import { handleCallback } from '../services/leadService.js';

export const internalRouter = Router();

internalRouter.post(
  '/followups/result',
  requireInternalSecret,
  validate({ body: internalCallbackSchema }),
  async (req, res, next) => {
    try {
      const result = await handleCallback(req.body);
      if (result.status === 409) {
        return res
          .status(409)
          .json({ error: { code: 'CONFLICT', message: result.message } });
      }
      res.json({ data: { status: 'ok' } });
    } catch (err) {
      next(err);
    }
  },
);
