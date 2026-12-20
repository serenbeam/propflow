import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { campaignsRouter } from './routes/campaigns.js';
import { publicCampaignRouter } from './routes/publicCampaign.js';
import { publicLeadsRouter } from './routes/publicLeads.js';
import { aiRouter } from './routes/ai.js';
import { leadsRouter } from './routes/leads.js';
import { dashboardRouter } from './routes/dashboard.js';
import { internalRouter } from './routes/internal.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ data: { status: 'ok' } });
  });

  app.use('/api/campaigns', campaignsRouter);
  app.use('/api/public/campaigns', publicCampaignRouter);
  app.use('/api/public/campaigns', publicLeadsRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/leads', leadsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/internal', internalRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
