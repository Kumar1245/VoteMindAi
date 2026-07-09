import { Router } from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/api-response.js';
import { requireAuth } from '../../middlewares/auth.js';
import { SurveyModel } from './survey.model.js';

export const surveyRouter = Router();
surveyRouter.get('/', asyncHandler(async (_request, response) => {
  const data = mongoose.connection.readyState === 1
    ? await SurveyModel.find().select('-questions').sort({ createdAt: -1 }).limit(100).lean()
    : [{ id: 'survey-1', title: 'Mohali voter pulse', status: 'published', responseCount: 12486, languages: ['pa', 'hi', 'en'] }];
  sendSuccess(response, data);
}));
surveyRouter.post('/', requireAuth, asyncHandler(async (request, response) => {
  const data = await SurveyModel.create({ ...request.body, organizationId: response.locals.auth.organizationId });
  sendSuccess(response, data, 201);
}));
