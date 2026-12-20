import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  campaignCreateSchema,
  campaignUpdateSchema,
  campaignIdSchema,
} from '../schemas/campaign.js';
import * as campaignService from '../services/campaignService.js';

export const campaignsRouter = Router();

campaignsRouter.use(requireAdmin);

campaignsRouter.post(
  '/',
  validate({ body: campaignCreateSchema }),
  async (req, res, next) => {
    try {
      const campaign = await campaignService.createCampaign(req.body);
      res.status(201).json({ data: { campaign } });
    } catch (err) {
      next(err);
    }
  },
);

campaignsRouter.get('/', async (req, res, next) => {
  try {
    const campaigns = await campaignService.listActiveCampaigns();
    res.json({ data: campaigns });
  } catch (err) {
    next(err);
  }
});

campaignsRouter.get(
  '/:id',
  validate({ params: campaignIdSchema }),
  async (req, res, next) => {
    try {
      const campaign = await campaignService.getCampaignById(req.params.id);
      if (!campaign) {
        return res
          .status(404)
          .json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
      }
      res.json({ data: { campaign } });
    } catch (err) {
      next(err);
    }
  },
);

campaignsRouter.patch(
  '/:id',
  validate({ params: campaignIdSchema, body: campaignUpdateSchema }),
  async (req, res, next) => {
    try {
      const campaign = await campaignService.updateCampaign(req.params.id, req.body);
      if (!campaign) {
        return res
          .status(404)
          .json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
      }
      res.json({ data: { campaign } });
    } catch (err) {
      next(err);
    }
  },
);
