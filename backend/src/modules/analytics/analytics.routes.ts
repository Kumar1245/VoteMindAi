import { Router } from 'express';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/api-response.js';
import { requireAuth } from '../../middlewares/auth.js';
import { AnalyticsService } from './analytics.service.js';

const service = new AnalyticsService();
export const analyticsRouter = Router();

analyticsRouter.get('/overview', requireAuth, asyncHandler(async (_request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  sendSuccess(response, await service.getOverview(response.locals.auth.userId));
}));
