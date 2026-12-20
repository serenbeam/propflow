import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  publicLeadCreateSchema,
  publicCampaignSlugSchema,
} from '../schemas/lead.js';
import * as campaignService from '../services/campaignService.js';
import * as leadService from '../services/leadService.js';
import * as n8nService from '../services/n8nService.js';
import { config } from '../config.js';

export const publicLeadsRouter = Router();

publicLeadsRouter.post(
  '/:slug/leads',
  validate({ params: publicCampaignSlugSchema, body: publicLeadCreateSchema }),
  async (req, res, next) => {
    try {
      const campaign = await campaignService.getActiveCampaignBySlug(req.params.slug);
      if (!campaign) {
        return res
          .status(404)
          .json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
      }

      const lead = await leadService.createPublicLead(campaign, req.body);

      const payload = n8nService.buildPayload({
        lead,
        campaign,
        callbackUrl: config.internalCallbackUrl,
      });
      const result = await n8nService.notifyN8n(payload);
      if (result.status === 'failed') {
        await leadService.markLeadFailed(lead.id);
      }

      res.status(201).json({ data: { id: lead.id } });
    } catch (err) {
      next(err);
    }
  },
);
