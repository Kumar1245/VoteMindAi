import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../../common/app-error.js';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/api-response.js';
import { requireAuth } from '../../middlewares/auth.js';
import { NewsArticleModel } from './news.model.js';
import { NewsService } from './news.service.js';

const newsService = new NewsService();

const localNewsQuerySchema = z.object({
  state: z.string().optional(),
  district: z.string().optional(),
  keywords: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const newsFilterSchema = z.object({
  sentiment: z.enum(['positive', 'neutral', 'negative']).optional(),
  geographyId: z.string().optional(),
});

export const newsRouter = Router();

// Original news listing endpoint
newsRouter.get('/', asyncHandler(async (request, response) => {
  const { sentiment, geographyId } = newsFilterSchema.parse(request.query);

  const filter: any = {
    ...(sentiment ? { 'sentiment.label': sentiment } : {}),
    ...(geographyId ? { geographyIds: geographyId } : {}),
  };

  const data = mongoose.connection.readyState === 1
    ? await NewsArticleModel.find(filter).sort({ publishedAt: -1 }).limit(100).lean()
    : [
        {
          id: 'news-1',
          title: 'Local infrastructure and water supply lead public discussion',
          sourceName: 'VoteMind preview',
          sentiment: { label: 'neutral', score: 0.08 },
        },
      ];

  sendSuccess(response, data);
}));

// Fetch local news from NewsData.io
newsRouter.post('/fetch-local', asyncHandler(async (request, response) => {
  const { state, district, keywords, limit } = localNewsQuerySchema.parse(request.query);

  if (!state) {
    throw new AppError('State parameter is required', 400, 'MISSING_STATE');
  }

  const articles = await newsService.fetchLocalNews({
    state,
    district,
    keywords: keywords ? keywords.split(',').map((k) => k.trim()) : undefined,
    limit,
  });

  sendSuccess(response, {
    state,
    district: district || null,
    articlesCount: articles.length,
    articles: articles.slice(0, limit),
    provider: 'newsdata.io',
  });
}));

// Ingest local news into database
newsRouter.post('/ingest', asyncHandler(async (request, response) => {
  const { state, district, keywords } = localNewsQuerySchema.parse(request.body);

  if (!state) {
    throw new AppError('State parameter is required', 400, 'MISSING_STATE');
  }

  const result = await newsService.ingestLocalNews({
    state,
    district,
    keywords: keywords ? keywords.split(',').map((k) => k.trim()) : undefined,
  });

  if (!result.success) {
    throw new AppError(result.error || 'Failed to ingest news', 500, 'INGESTION_FAILED');
  }

  sendSuccess(response, result);
}));

// Get area-specific news insights
newsRouter.get('/insights/:state', asyncHandler(async (request, response) => {
  const state = typeof request.params.state === 'string' ? request.params.state : '';
  const parsedQuery = localNewsQuerySchema.parse(request.query);
  const district = typeof parsedQuery.district === 'string' ? parsedQuery.district : undefined;

  const insights = await newsService.getLocalNewsInsights(state, district);

  sendSuccess(response, {
    area: `${district ? `${district}, ` : ''}${state}`,
    insights,
  });
}));

// Search news by topic
newsRouter.get('/search', asyncHandler(async (request, response) => {
  const { keywords, limit } = localNewsQuerySchema.parse(request.query);

  if (!keywords) {
    throw new AppError('Keywords parameter is required', 400, 'MISSING_KEYWORDS');
  }

  const searchRegex = keywords.split(',').join('|');

  const data = mongoose.connection.readyState === 1
    ? await NewsArticleModel.find({
        $or: [
          { title: { $regex: searchRegex, $options: 'i' } },
          { summary: { $regex: searchRegex, $options: 'i' } },
          { categories: { $regex: searchRegex, $options: 'i' } },
        ],
      })
        .sort({ publishedAt: -1 })
        .limit(limit)
        .lean()
    : [];

  sendSuccess(response, {
    query: keywords,
    resultsCount: data.length,
    results: data,
  });
}));
