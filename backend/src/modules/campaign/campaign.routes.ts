import { Router } from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/api-response.js';
import { requireAuth } from '../../middlewares/auth.js';
import { CampaignTaskModel } from './campaign.model.js';

export const campaignRouter = Router();
campaignRouter.get('/tasks', asyncHandler(async (_request, response) => {
  const data = mongoose.connection.readyState === 1
    ? await CampaignTaskModel.find().sort({ dueAt: 1 }).limit(200).lean()
    : [
        { id: 'task-1', title: 'Youth sports outreach', status: 'in_progress', priority: 'high', category: 'event' },
        { id: 'task-2', title: 'Sector 78 door-to-door', status: 'todo', priority: 'high', category: 'door_to_door' },
      ];
  sendSuccess(response, data);
}));
campaignRouter.post('/tasks', requireAuth, asyncHandler(async (request, response) => {
  const data = await CampaignTaskModel.create({ ...request.body, organizationId: response.locals.auth.organizationId });
  sendSuccess(response, data, 201);
}));
