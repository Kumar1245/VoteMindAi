import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../../common/app-error.js';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/api-response.js';
import { requireAuth } from '../../middlewares/auth.js';
import { AnalyticsService } from '../analytics/analytics.service.js';
import { GroqPredictionService } from '../analytics/grok-prediction.service.js';
import { CandidateModel } from '../candidate/candidate.model.js';
import { UserModel } from '../auth/auth.model.js';

const askSchema = z.object({
  question: z.string().trim().min(3).max(600),
});

const analyticsService = new AnalyticsService();
const groqService = new GroqPredictionService();

export const chatRouter = Router();

chatRouter.post('/ask', requireAuth, asyncHandler(async (request, response) => {
  const { question } = askSchema.parse(request.body);
  const userId = response.locals.auth.userId as string;
  const overview = await analyticsService.getOverview(userId);
  const canQueryMongoUser = mongoose.isValidObjectId(userId);
  const user = canQueryMongoUser ? await UserModel.findById(userId).lean() : null;
  const candidate = canQueryMongoUser ? await CandidateModel.findOne({ userId }).lean() : null;
  const profile = user?.candidateProfile;

  const answer = await groqService.answerCopilotQuestion(question, {
    candidateName: user?.name ?? candidate?.name ?? 'Candidate',
    party: profile?.party ?? candidate?.party ?? 'Candidate',
    state: overview.location.state,
    constituency: overview.location.constituency,
    ...(overview.location.districtCity ? { districtCity: overview.location.districtCity } : {}),
    overview: {
      supportPercentage: overview.supportPercentage,
      winningProbability: overview.winningProbability,
      confidence: overview.confidence,
      candidateScore: overview.candidateScore,
      topIssues: overview.topIssues,
      predictionFactors: overview.predictionFactors,
    },
  });

  if (!answer) {
    throw new AppError('AI Copilot is temporarily unavailable. Check GROQ_API_KEY and model access.', 503, 'COPILOT_UNAVAILABLE');
  }

  sendSuccess(response, answer);
}));
