import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { sendSuccess } from '../../common/api-response.js';
import { asyncHandler } from '../../common/async-handler.js';
import { requireAuth } from '../../middlewares/auth.js';
import { GeographyModel } from './geography.model.js';
import { HeatmapService } from './heatmap.service.js';
import { CandidateModel } from '../candidate/candidate.model.js';
import { NewsArticleModel } from '../news/news.model.js';

const heatmapService = new HeatmapService();

const heatmapQuerySchema = z.object({
  state: z.string(),
  districtCity: z.string().optional(),
});

const punjabPreview = [
  { code: 'PB-SAS', name: 'SAS Nagar (Mohali)', type: 'district', stateCode: 'PB' },
  { code: 'PB-AS-052', name: 'Kharar', type: 'constituency', stateCode: 'PB', constituencyType: 'vidhan_sabha' },
  { code: 'PB-AS-053', name: 'SAS Nagar', type: 'constituency', stateCode: 'PB', constituencyType: 'vidhan_sabha' },
  { code: 'PB-AS-112', name: 'Dera Bassi', type: 'constituency', stateCode: 'PB', constituencyType: 'vidhan_sabha' },
];

export const geographyRouter = Router();

// Original geography endpoint
geographyRouter.get('/', asyncHandler(async (request, response) => {
  const filter = {
    ...(request.query.type ? { type: request.query.type } : {}),
    ...(request.query.parentId ? { parentId: request.query.parentId } : {}),
    ...(request.query.stateCode ? { stateCode: request.query.stateCode } : {}),
  };
  const data = mongoose.connection.readyState === 1
    ? await GeographyModel.find(filter).sort({ type: 1, name: 1 }).limit(500).lean()
    : punjabPreview.filter((item) => !request.query.type || item.type === request.query.type);
  sendSuccess(response, data);
}));

// Heatmap data endpoint
geographyRouter.get('/heatmap/data', asyncHandler(async (request, response) => {
  const { state, districtCity } = heatmapQuerySchema.parse(request.query);

  const candidates = mongoose.connection.readyState === 1
    ? await CandidateModel.find({ state, ...(districtCity ? { district: districtCity } : {}) }).lean()
    : [];

  const news = mongoose.connection.readyState === 1
    ? await NewsArticleModel.find({ categories: { $regex: state, $options: 'i' } }).limit(50).lean()
    : [];

  const heatmapData = heatmapService.generateHeatmapData(state, candidates, news, []);

  sendSuccess(response, {
    state,
    districtCity: districtCity || null,
    heatmapPoints: heatmapData,
    googleMapsEnabled: !!process.env.GOOGLE_MAPS_API_KEY,
    bounds: {
      north: 35.0,
      south: 8.0,
      east: 97.0,
      west: 68.0,
    },
  });
}));

// Area insights endpoint
geographyRouter.get('/area-insights', asyncHandler(async (request, response) => {
  const { state, districtCity } = heatmapQuerySchema.parse(request.query);

  const candidates = mongoose.connection.readyState === 1
    ? await CandidateModel.find({ state, ...(districtCity ? { district: districtCity } : {}) }).lean()
    : [];

  const news = mongoose.connection.readyState === 1
    ? await NewsArticleModel.find({ categories: { $regex: state, $options: 'i' } }).limit(50).lean()
    : [];

  const areaInsight = heatmapService.generateAreaInsight(state, districtCity || state, candidates, news, []);

  sendSuccess(response, areaInsight);
}));

// Campaign routes optimization
geographyRouter.get('/campaign-routes', asyncHandler(async (request, response) => {
  const { state } = heatmapQuerySchema.parse(request.query);

  const destinations = mongoose.connection.readyState === 1
    ? await CandidateModel.find({ state }).select('name district').lean()
    : [];

  const routes = heatmapService.getCampaignRoutes(
    state,
    destinations.map((d) => ({
      name: d.name || 'Location',
      lat: 20 + Math.random() * 10,
      lng: 75 + Math.random() * 10,
    }))
  );

  sendSuccess(response, {
    state,
    routes,
    destinationCount: destinations.length,
  });
}));

// States list endpoint (for dropdown/selection)
geographyRouter.get('/states/list', asyncHandler(async (_request, response) => {
  const states = heatmapService.getIndianStates();
  sendSuccess(response, states);
}));
