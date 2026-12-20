import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { leadsQuerySchema, leadIdSchema } from '../schemas/leadsQuery.js';
import * as leadsQueryService from '../services/leadsQueryService.js';
import * as leadService from '../services/leadService.js';

export const leadsRouter = Router();

leadsRouter.use(requireAdmin);

leadsRouter.get(
  '/',
  validate({ query: leadsQuerySchema }),
  async (req, res, next) => {
    try {
      const { leads, campaignOptions } = await leadsQueryService.listLeads({
        search: req.query.search,
        campaignId: req.query.campaign_id,
        status: req.query.status,
      });
      res.json({ data: leads, meta: { campaign_options: campaignOptions } });
    } catch (err) {
      next(err);
    }
  },
);

leadsRouter.get(
  '/:id',
  validate({ params: leadIdSchema }),
  async (req, res, next) => {
    try {
      const lead = await leadService.getLeadById(req.params.id);
      if (!lead) {
        return res
          .status(404)
          .json({ error: { code: 'NOT_FOUND', message: 'Lead not found' } });
      }

      const { campaigns, ...rest } = lead;
      res.json({
        data: {
          ...rest,
          campaign: campaigns
            ? {
                id: campaigns.id,
                name: campaigns.name,
                property_name: campaigns.property_name,
                slug: campaigns.slug,
              }
            : null,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
