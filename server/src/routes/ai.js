import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generateCaptionSchema } from '../schemas/ai.js';
import * as campaignService from '../services/campaignService.js';
import * as aiService from '../services/aiService.js';

export const aiRouter = Router();

aiRouter.use(requireAdmin);

aiRouter.post(
  '/generate-caption',
  validate({ body: generateCaptionSchema }),
  async (req, res, next) => {
    try {
      const campaign = await campaignService.getCampaignById(req.body.campaign_id);
      if (!campaign) {
        return res
          .status(404)
          .json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
      }

      const caption = await aiService.generateCaption({
        campaign,
        keyInformation: req.body.key_information,
      });
      res.json({ data: { caption } });
    } catch (err) {
      next(err);
    }
  },
);
