import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import * as dashboardService from '../services/dashboardService.js';

export const dashboardRouter = Router();

dashboardRouter.use(requireAdmin);

dashboardRouter.get('/', async (req, res, next) => {
  try {
    const data = await dashboardService.getDashboard();
    res.json({ data });
  } catch (err) {
    next(err);
  }
});
