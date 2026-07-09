import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../../common/app-error.js';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/api-response.js';
import { requireAuth } from '../../middlewares/auth.js';
import { AnalyticsService } from '../analytics/analytics.service.js';
import { getGroqConfigStatus, GroqPredictionService } from '../analytics/grok-prediction.service.js';
import { CandidateModel } from '../candidate/candidate.model.js';
import { UserModel } from '../auth/auth.model.js';
import { NewsArticleModel } from '../news/news.model.js';

const askSchema = z.object({
  question: z.string().trim().min(3).max(600),
});

const analyticsService = new AnalyticsService();
const groqService = new GroqPredictionService();

const previewCandidates = [
  {
    name: 'Karan Singh',
    party: 'Independent',
    constituency: 'SAS Nagar',
    district: 'SAS Nagar (Mohali)',
    state: 'Punjab',
    status: 'active',
    education: 'Postgraduate',
    profession: 'Public service & entrepreneurship',
    criminalCases: 0,
    assets: 18400000,
    liabilities: 2100000,
    biography: 'Constituency-focused candidate working on civic infrastructure, youth opportunity, healthcare access, and transparent local governance.',
  },
  {
    name: 'Gurpreet Kaur',
    party: 'Punjab People’s Front',
    constituency: 'SAS Nagar',
    district: 'SAS Nagar (Mohali)',
    state: 'Punjab',
    status: 'active',
    education: 'LLB',
    profession: 'Advocate',
    criminalCases: 1,
    assets: 29600000,
    liabilities: 4800000,
    biography: 'Advocate and party organizer with a ward network focused on municipal services and women’s safety.',
  },
  {
    name: 'Harjit Singh',
    party: 'Jan Lok Alliance',
    constituency: 'Kharar',
    district: 'SAS Nagar (Mohali)',
    state: 'Punjab',
    status: 'monitoring',
    education: 'Graduate',
    profession: 'Agriculturist',
    criminalCases: 0,
    assets: 12100000,
    liabilities: 900000,
    biography: 'Rural organizer with a base in agricultural communities and village-level cooperative networks.',
  },
];

const previewWorkspace = {
  name: 'Karan Singh',
  party: 'Independent',
};

export const chatRouter = Router();

chatRouter.get('/status', requireAuth, asyncHandler(async (_request, response) => {
  const status = getGroqConfigStatus();

  sendSuccess(response, {
    provider: 'groq',
    configured: status.configured,
    model: status.model,
    baseUrl: status.baseUrl,
    message: status.configured
      ? 'Groq is configured. If answers fail, check model access, quota, and backend logs.'
      : 'GROQ_API_KEY is missing from backend/.env.',
  });
}));

chatRouter.post('/ask', requireAuth, asyncHandler(async (request, response) => {
  const { question } = askSchema.parse(request.body);
  const userId = response.locals.auth.userId as string;
  const overview = await analyticsService.getOverview(userId);
  const canQueryMongoUser = mongoose.isValidObjectId(userId);
  const user = canQueryMongoUser ? await UserModel.findById(userId).lean() : null;
  const candidate = canQueryMongoUser ? await CandidateModel.findOne({ userId }).lean() : null;
  const profile = user?.candidateProfile;
  const areaFilter = {
    state: overview.location.state,
    ...(overview.location.districtCity ? { district: overview.location.districtCity } : {}),
  };
  const trackedCandidates = canQueryMongoUser
    ? await CandidateModel.find(areaFilter)
      .sort({ status: 1, name: 1 })
      .limit(12)
      .select('name party constituency district state status education profession criminalCases assets liabilities biography')
      .lean()
    : previewCandidates;
  const recentNews = canQueryMongoUser
    ? await NewsArticleModel.find({
      categories: { $regex: overview.location.districtCity ? `${overview.location.state}|${overview.location.districtCity}` : overview.location.state, $options: 'i' },
    })
      .sort({ publishedAt: -1 })
      .limit(8)
      .select('title sourceName sentiment publishedAt summary')
      .lean()
    : [];

  const answer = await groqService.answerCopilotQuestion(question, {
    candidateName: user?.name ?? candidate?.name ?? (!canQueryMongoUser ? previewWorkspace.name : 'Candidate'),
    party: profile?.party ?? candidate?.party ?? (!canQueryMongoUser ? previewWorkspace.party : 'Candidate'),
    state: overview.location.state,
    constituency: overview.location.constituency,
    ...(overview.location.districtCity ? { districtCity: overview.location.districtCity } : {}),
    trackedCandidates: trackedCandidates.map((item) => ({
      name: item.name,
      party: item.party,
      ...(item.constituency ? { constituency: item.constituency } : {}),
      ...(item.district ? { district: item.district } : {}),
      ...(item.state ? { state: item.state } : {}),
      ...(item.status ? { status: item.status } : {}),
      ...(item.education ? { education: item.education } : {}),
      ...(item.profession ? { profession: item.profession } : {}),
      ...(typeof item.criminalCases === 'number' ? { criminalCases: item.criminalCases } : {}),
      ...(typeof item.assets === 'number' ? { assets: item.assets } : {}),
      ...(typeof item.liabilities === 'number' ? { liabilities: item.liabilities } : {}),
      ...(item.biography ? { biography: item.biography } : {}),
    })),
    recentNews: recentNews.map((item) => ({
      title: item.title,
      sourceName: item.sourceName,
      ...(item.sentiment?.label ? { sentiment: item.sentiment.label } : {}),
      ...(item.publishedAt ? { publishedAt: item.publishedAt.toISOString() } : {}),
      ...(item.summary ? { summary: item.summary } : {}),
    })),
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
    const status = getGroqConfigStatus();
    throw new AppError(
      status.configured
        ? 'AI Copilot is temporarily unavailable. Check Groq model access, quota, and backend logs.'
        : 'AI Copilot is not configured. Add GROQ_API_KEY to backend/.env and restart the backend.',
      503,
      'COPILOT_UNAVAILABLE',
      {
        provider: 'groq',
        configured: status.configured,
        model: status.model,
      },
    );
  }

  sendSuccess(response, answer);
}));
