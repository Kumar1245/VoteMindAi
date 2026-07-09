import mongoose from 'mongoose';
import { CandidateModel } from '../candidate/candidate.model.js';
import { UserModel } from '../auth/auth.model.js';
import { NewsArticleModel } from '../news/news.model.js';
import { GroqPredictionService, type AiPredictionInsight } from './grok-prediction.service.js';

export interface DashboardOverview {
  location: {
    state: string;
    constituency: string;
    districtCity?: string;
    scope: 'candidate-workspace' | 'india-preview';
  };
  candidateScore: number;
  supportPercentage: number;
  winningProbability: number;
  confidence: number;
  volunteerCount: number;
  campaignProgress: number;
  surveyResponses: number;
  sentiment: { positive: number; neutral: number; negative: number };
  supportTrend: Array<{ label: string; value: number }>;
  topIssues: Array<{ name: string; mentions: number; trend: 'up' | 'down' | 'stable' }>;
  recentActivity: Array<{ id: string; title: string; detail: string; time: string }>;
  predictionFactors: Array<{ label: string; value: number; direction: 'positive' | 'negative' | 'neutral' }>;
  aiPrediction?: AiPredictionInsight;
}

const stateIssueProfiles: Record<string, Array<{ name: string; trend: 'up' | 'down' | 'stable' }>> = {
  'andhra pradesh': [{ name: 'Irrigation and farming', trend: 'up' }, { name: 'Jobs and investment', trend: 'stable' }, { name: 'Road connectivity', trend: 'up' }, { name: 'Welfare delivery', trend: 'stable' }],
  'arunachal pradesh': [{ name: 'Road connectivity', trend: 'up' }, { name: 'Border infrastructure', trend: 'stable' }, { name: 'Education access', trend: 'stable' }, { name: 'Healthcare reach', trend: 'up' }],
  'assam': [{ name: 'Flood protection', trend: 'up' }, { name: 'Tea worker welfare', trend: 'stable' }, { name: 'Border security', trend: 'stable' }, { name: 'Youth employment', trend: 'up' }],
  'bihar': [{ name: 'Jobs and migration', trend: 'up' }, { name: 'Roads and bridges', trend: 'stable' }, { name: 'Education quality', trend: 'up' }, { name: 'Law and order', trend: 'stable' }],
  'chhattisgarh': [{ name: 'Tribal welfare', trend: 'up' }, { name: 'Paddy procurement', trend: 'stable' }, { name: 'Mining jobs', trend: 'stable' }, { name: 'Rural healthcare', trend: 'up' }],
  'goa': [{ name: 'Tourism livelihoods', trend: 'stable' }, { name: 'Coastal protection', trend: 'up' }, { name: 'Urban traffic', trend: 'up' }, { name: 'Waste management', trend: 'stable' }],
  'delhi': [{ name: 'Air pollution', trend: 'up' }, { name: 'Water supply', trend: 'up' }, { name: 'Public transport', trend: 'stable' }, { name: 'Housing costs', trend: 'stable' }],
  'gujarat': [{ name: 'Urban infrastructure', trend: 'stable' }, { name: 'Small business growth', trend: 'up' }, { name: 'Water management', trend: 'stable' }, { name: 'Industrial jobs', trend: 'up' }],
  'haryana': [{ name: 'Farmer incomes', trend: 'up' }, { name: 'Youth employment', trend: 'up' }, { name: 'Urban services', trend: 'stable' }, { name: 'Law and order', trend: 'stable' }],
  'himachal pradesh': [{ name: 'Tourism recovery', trend: 'stable' }, { name: 'Road safety', trend: 'up' }, { name: 'Horticulture prices', trend: 'up' }, { name: 'Disaster resilience', trend: 'stable' }],
  'jharkhand': [{ name: 'Tribal land rights', trend: 'stable' }, { name: 'Mining employment', trend: 'up' }, { name: 'Rural roads', trend: 'stable' }, { name: 'Water access', trend: 'up' }],
  'karnataka': [{ name: 'Urban mobility', trend: 'up' }, { name: 'Water security', trend: 'up' }, { name: 'Startup and jobs', trend: 'stable' }, { name: 'Farmer support', trend: 'stable' }],
  'kerala': [{ name: 'Healthcare access', trend: 'stable' }, { name: 'Employment abroad', trend: 'up' }, { name: 'Coastal protection', trend: 'stable' }, { name: 'Cost of living', trend: 'up' }],
  'madhya pradesh': [{ name: 'Farm procurement', trend: 'up' }, { name: 'Women welfare', trend: 'stable' }, { name: 'Road infrastructure', trend: 'stable' }, { name: 'Tribal development', trend: 'up' }],
  'maharashtra': [{ name: 'Urban housing', trend: 'up' }, { name: 'Farmer distress', trend: 'up' }, { name: 'Industry and jobs', trend: 'stable' }, { name: 'Water supply', trend: 'stable' }],
  'manipur': [{ name: 'Peace and security', trend: 'up' }, { name: 'Relief and rehabilitation', trend: 'up' }, { name: 'Road connectivity', trend: 'stable' }, { name: 'Youth employment', trend: 'stable' }],
  'meghalaya': [{ name: 'Road connectivity', trend: 'up' }, { name: 'Tourism livelihoods', trend: 'stable' }, { name: 'Coal and environment', trend: 'stable' }, { name: 'Healthcare access', trend: 'up' }],
  'mizoram': [{ name: 'Border trade', trend: 'stable' }, { name: 'Youth jobs', trend: 'up' }, { name: 'Road connectivity', trend: 'stable' }, { name: 'Social welfare', trend: 'stable' }],
  'nagaland': [{ name: 'Peace process', trend: 'stable' }, { name: 'Road connectivity', trend: 'up' }, { name: 'Youth employment', trend: 'up' }, { name: 'Local enterprise', trend: 'stable' }],
  'odisha': [{ name: 'Cyclone resilience', trend: 'stable' }, { name: 'Industrial jobs', trend: 'up' }, { name: 'Tribal welfare', trend: 'stable' }, { name: 'Irrigation access', trend: 'up' }],
  'punjab': [{ name: 'Water supply', trend: 'up' }, { name: 'Youth employment', trend: 'up' }, { name: 'Farm incomes', trend: 'stable' }, { name: 'Public healthcare', trend: 'down' }],
  'rajasthan': [{ name: 'Water scarcity', trend: 'up' }, { name: 'Women safety', trend: 'stable' }, { name: 'Tourism jobs', trend: 'stable' }, { name: 'Rural roads', trend: 'up' }],
  'sikkim': [{ name: 'Tourism quality', trend: 'stable' }, { name: 'Road resilience', trend: 'up' }, { name: 'Organic farming', trend: 'stable' }, { name: 'Youth opportunities', trend: 'up' }],
  'tamil nadu': [{ name: 'Industrial jobs', trend: 'stable' }, { name: 'Urban flooding', trend: 'up' }, { name: 'Education access', trend: 'stable' }, { name: 'Fisher welfare', trend: 'up' }],
  'telangana': [{ name: 'Urban expansion', trend: 'up' }, { name: 'Irrigation', trend: 'stable' }, { name: 'IT jobs', trend: 'stable' }, { name: 'Welfare targeting', trend: 'up' }],
  'tripura': [{ name: 'Border trade', trend: 'stable' }, { name: 'Rubber and bamboo jobs', trend: 'up' }, { name: 'Road connectivity', trend: 'stable' }, { name: 'Tribal welfare', trend: 'stable' }],
  'uttar pradesh': [{ name: 'Law and order', trend: 'stable' }, { name: 'Jobs and skills', trend: 'up' }, { name: 'Rural roads', trend: 'stable' }, { name: 'Electricity supply', trend: 'down' }],
  'uttarakhand': [{ name: 'Hill roads safety', trend: 'up' }, { name: 'Tourism pressure', trend: 'stable' }, { name: 'Disaster preparedness', trend: 'stable' }, { name: 'Migration and jobs', trend: 'up' }],
  'west bengal': [{ name: 'Jobs and industry', trend: 'up' }, { name: 'Local governance', trend: 'stable' }, { name: 'Flooding and drainage', trend: 'up' }, { name: 'Healthcare access', trend: 'stable' }],
  'andaman and nicobar islands': [{ name: 'Island connectivity', trend: 'stable' }, { name: 'Tourism livelihoods', trend: 'up' }, { name: 'Healthcare access', trend: 'stable' }, { name: 'Disaster readiness', trend: 'stable' }],
  'chandigarh': [{ name: 'Urban services', trend: 'stable' }, { name: 'Housing affordability', trend: 'up' }, { name: 'Traffic management', trend: 'up' }, { name: 'Public safety', trend: 'stable' }],
  'dadra and nagar haveli and daman and diu': [{ name: 'Industrial jobs', trend: 'stable' }, { name: 'Coastal livelihoods', trend: 'stable' }, { name: 'Urban services', trend: 'up' }, { name: 'Worker welfare', trend: 'stable' }],
  'jammu and kashmir': [{ name: 'Security and peace', trend: 'stable' }, { name: 'Tourism livelihoods', trend: 'up' }, { name: 'Apple growers', trend: 'stable' }, { name: 'Youth employment', trend: 'up' }],
  'ladakh': [{ name: 'Connectivity and roads', trend: 'up' }, { name: 'Border infrastructure', trend: 'stable' }, { name: 'Tourism balance', trend: 'stable' }, { name: 'Cold desert livelihoods', trend: 'stable' }],
  'lakshadweep': [{ name: 'Island transport', trend: 'up' }, { name: 'Fisher livelihoods', trend: 'stable' }, { name: 'Coastal protection', trend: 'stable' }, { name: 'Healthcare access', trend: 'up' }],
  'puducherry': [{ name: 'Tourism jobs', trend: 'stable' }, { name: 'Urban drainage', trend: 'up' }, { name: 'Fisher welfare', trend: 'stable' }, { name: 'Public services', trend: 'stable' }],
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function stableScore(seed: string, min: number, max: number): number {
  const total = [...seed].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return min + (total % (max - min + 1));
}

function stateIssues(state: string) {
  return stateIssueProfiles[state.trim().toLowerCase()] ?? [
    { name: 'Local infrastructure', trend: 'up' as const },
    { name: 'Youth employment', trend: 'up' as const },
    { name: 'Public services', trend: 'stable' as const },
    { name: 'Healthcare access', trend: 'stable' as const },
  ];
}

const previewWorkspace = {
  name: 'Karan Singh',
  party: 'Independent',
  state: 'Punjab',
  constituency: 'SAS Nagar',
  districtCity: 'SAS Nagar (Mohali)',
};

export class AnalyticsService {
  constructor(private readonly groqPrediction = new GroqPredictionService()) {}

  async getOverview(userId?: string): Promise<DashboardOverview> {
    const canQueryMongoUser = Boolean(userId && mongoose.isValidObjectId(userId));
    const user = canQueryMongoUser ? await UserModel.findById(userId).lean() : null;
    const candidate = canQueryMongoUser ? await CandidateModel.findOne({ userId }).lean() : null;
    const profile = user?.candidateProfile;
    const preview = userId === 'preview-candidate' ? previewWorkspace : null;
    const state = profile?.state ?? candidate?.state ?? preview?.state ?? 'India';
    const constituency = profile?.constituency ?? candidate?.constituency ?? preview?.constituency ?? 'National workspace';
    const districtCity = profile?.districtCity ?? candidate?.district ?? preview?.districtCity;
    const party = profile?.party ?? candidate?.party ?? preview?.party ?? 'Candidate';
    const seed = `${state}:${districtCity ?? ''}:${constituency}:${party}`;
    const newsArticles = mongoose.connection.readyState === 1
      ? await NewsArticleModel.find({
        categories: { $regex: districtCity ? `${state}|${districtCity}` : state, $options: 'i' },
      }).sort({ publishedAt: -1 }).limit(100).lean()
      : [];
    const liveSentiment = newsArticles.length > 0
      ? {
        positive: newsArticles.filter((article) => article.sentiment?.label === 'positive').length,
        neutral: newsArticles.filter((article) => article.sentiment?.label === 'neutral').length,
        negative: newsArticles.filter((article) => article.sentiment?.label === 'negative').length,
      }
      : null;
    const supportPercentage = stableScore(seed, 24, 48) + Number((stableScore(`${seed}:decimal`, 0, 9) / 10).toFixed(1));
    const candidateScore = clamp(Math.round(supportPercentage * 1.55 + stableScore(`${seed}:score`, 8, 20)), 35, 88);
    const confidence = clamp(stableScore(`${seed}:confidence`, 52, 78), 45, 86);
    const winningProbability = clamp(Math.round((supportPercentage - 20) * 1.65 + confidence * 0.32), 8, 82);
    const issues = stateIssues(state);
    const topIssues = issues.map((issue, index) => ({
      ...issue,
      mentions: stableScore(`${seed}:${issue.name}`, 320, 2400) - index * 80,
    }));
    const predictionFactors: DashboardOverview['predictionFactors'] = [
      { label: 'Survey signal', value: clamp(Math.round(supportPercentage + 12), 0, 100), direction: 'positive' },
      { label: 'Field momentum', value: clamp(candidateScore, 0, 100), direction: candidateScore > 60 ? 'positive' : 'neutral' },
      { label: 'Local issue fit', value: stableScore(`${seed}:fit`, 35, 82), direction: 'neutral' },
      { label: 'Opposition pressure', value: stableScore(`${seed}:opp`, 18, 58), direction: 'negative' },
    ];
    const aiPrediction = await this.groqPrediction.explainPrediction({
      candidateName: user?.name ?? candidate?.name ?? preview?.name ?? 'Candidate',
      party,
      state,
      constituency,
      ...(districtCity ? { districtCity } : {}),
      supportPercentage,
      winningProbability,
      confidence,
      candidateScore,
      topIssues,
      predictionFactors,
    });
    const adjustedSupportPercentage = aiPrediction ? clamp(Number((supportPercentage + aiPrediction.supportAdjustment).toFixed(1)), 0, 100) : supportPercentage;
    const adjustedWinningProbability = aiPrediction ? clamp(Math.round(winningProbability + aiPrediction.winningProbabilityAdjustment), 0, 100) : winningProbability;
    const adjustedConfidence = aiPrediction ? clamp(Math.round(confidence + aiPrediction.confidenceAdjustment), 0, 100) : confidence;

    return {
      location: {
        state,
        constituency,
        ...(districtCity ? { districtCity } : {}),
        scope: user ? 'candidate-workspace' : 'india-preview',
      },
      candidateScore,
      supportPercentage: adjustedSupportPercentage,
      winningProbability: adjustedWinningProbability,
      confidence: adjustedConfidence,
      volunteerCount: stableScore(`${seed}:volunteers`, 180, 4200),
      campaignProgress: clamp(stableScore(`${seed}:progress`, 18, 76), 0, 100),
      surveyResponses: stableScore(`${seed}:responses`, 900, 18500),
      sentiment: {
        positive: liveSentiment?.positive ?? clamp(Math.round(supportPercentage + stableScore(`${seed}:positive`, 8, 18)), 20, 72),
        neutral: liveSentiment?.neutral ?? stableScore(`${seed}:neutral`, 18, 34),
        negative: liveSentiment?.negative ?? stableScore(`${seed}:negative`, 10, 28),
      },
      supportTrend: [
        { label: 'Jan', value: clamp(Math.round(supportPercentage - 8), 8, 70) },
        { label: 'Feb', value: clamp(Math.round(supportPercentage - 6), 8, 70) },
        { label: 'Mar', value: clamp(Math.round(supportPercentage - 5 + stableScore(`${seed}:m`, -1, 1)), 8, 70) },
        { label: 'Apr', value: clamp(Math.round(supportPercentage - 3), 8, 70) },
        { label: 'May', value: clamp(Math.round(supportPercentage - 1), 8, 70) },
        { label: 'Jun', value: Math.round(supportPercentage) },
      ],
      topIssues,
      recentActivity: [
        { id: '1', title: `${constituency} voter pulse refreshed`, detail: `${state}${districtCity ? ` · ${districtCity}` : ''}`, time: '12m ago' },
        { id: '2', title: newsArticles[0]?.title ?? `${issues[0]?.name ?? 'Local issue'} moved in discussion`, detail: newsArticles[0] ? `${newsArticles[0].sourceName} · ${newsArticles[0].sentiment?.label ?? 'neutral'} sentiment` : `${party} workspace signal`, time: '1h ago' },
        { id: '3', title: aiPrediction ? 'Groq prediction refinement applied' : 'Prediction baseline recalculated', detail: `${adjustedConfidence}% confidence from available signals`, time: '3h ago' },
      ],
      predictionFactors,
      ...(aiPrediction ? { aiPrediction } : {}),
    };
  }
}
