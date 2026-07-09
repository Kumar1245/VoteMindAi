import { Router } from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/api-response.js';
import { ElectionResultModel } from './election.model.js';

export const electionRouter = Router();
electionRouter.get('/results', asyncHandler(async (request, response) => {
  const filter = {
    ...(request.query.year ? { year: Number(request.query.year) } : {}),
    ...(request.query.electionType ? { electionType: request.query.electionType } : {}),
    ...(request.query.constituencyId ? { constituencyId: request.query.constituencyId } : {}),
  };
  const data = mongoose.connection.readyState === 1 ? await ElectionResultModel.find(filter).sort({ year: -1, position: 1 }).limit(500).lean() : [];
  sendSuccess(response, data, 200, { source: mongoose.connection.readyState === 1 ? 'database' : 'preview' });
}));
