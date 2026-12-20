import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { publicCampaignSlugSchema } from '../schemas/lead.js';
import * as campaignService from '../services/campaignService.js';

export const publicCampaignRouter = Router();

publicCampaignRouter.get(
  '/:slug',
  validate({ params: publicCampaignSlugSchema }),
  async (req, res, next) => {
    try {
      const campaign = await campaignService.getActiveCampaignBySlug(req.params.slug);
      if (!campaign) {
        return res
          .status(404)
          .json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
      }

      // N-1: explicit public fields only (no internal fields leak).
      res.json({
        data: {
          slug: campaign.slug,
          name: campaign.name,
          property_name: campaign.property_name,
          property_description: campaign.property_description,
          price: campaign.price,
          currency: campaign.currency,
          location: campaign.location,
          image_url: campaign.image_url,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
