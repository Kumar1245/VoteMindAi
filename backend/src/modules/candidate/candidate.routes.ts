import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { asyncHandler } from '../../common/async-handler.js';
import { paginationMeta, paginationSchema } from '../../common/pagination.js';
import { sendSuccess } from '../../common/api-response.js';
import { requireAuth, requireRoles } from '../../middlewares/auth.js';
import { UserModel } from '../auth/auth.model.js';
import { CandidateModel } from './candidate.model.js';

const createCandidateSchema = z.object({
  name: z.string().min(2).max(120),
  party: z.string().min(1).max(80),
  constituencyId: z.string().optional(),
  electionYear: z.number().int().min(1950).max(2100).optional(),
  education: z.string().max(200).optional(),
  profession: z.string().max(120).optional(),
  assets: z.number().nonnegative().optional(),
  liabilities: z.number().nonnegative().optional(),
  criminalCases: z.number().int().nonnegative().optional(),
});

const preview = [
  {
    id: 'candidate-1',
    name: 'Karan Singh',
    initials: 'KS',
    party: 'Independent',
    partyShort: 'IND',
    constituency: 'SAS Nagar',
    district: 'SAS Nagar (Mohali)',
    electionYear: 2027,
    support: 41.8,
    winningProbability: 62,
    sentiment: 58,
    trend: 2.8,
    education: 'Postgraduate',
    profession: 'Public service & entrepreneurship',
    assets: 18400000,
    liabilities: 2100000,
    criminalCases: 0,
    age: 42,
    status: 'active',
    biography: 'A constituency-focused public leader working across civic infrastructure, youth opportunity, healthcare access, and transparent local governance.',
    source: { name: 'VoteMind verified profile', verifiedAt: '2026-06-20T00:00:00.000Z' },
    topIssues: ['Water supply', 'Youth employment', 'Primary healthcare'],
    strengths: ['Urban professionals', 'First-time voters', 'Volunteer network'],
    weakAreas: ['Women 45+', 'Peri-urban villages'],
    electionHistory: [
      { year: 2022, election: 'Punjab Assembly', votes: 32418, voteShare: 29.4, position: 2 },
      { year: 2017, election: 'Punjab Assembly', votes: 18462, voteShare: 18.1, position: 3 },
    ],
  },
  {
    id: 'candidate-2',
    name: 'Gurpreet Kaur',
    initials: 'GK',
    party: 'Punjab People’s Front',
    partyShort: 'PPF',
    constituency: 'SAS Nagar',
    district: 'SAS Nagar (Mohali)',
    electionYear: 2027,
    support: 36.2,
    winningProbability: 31,
    sentiment: 46,
    trend: -1.2,
    education: 'LLB',
    profession: 'Advocate',
    assets: 29600000,
    liabilities: 4800000,
    criminalCases: 1,
    age: 49,
    status: 'active',
    biography: 'An advocate and party organizer with a long-standing ward network and focus on municipal services and women’s safety.',
    source: { name: 'Public affidavit profile', verifiedAt: '2026-06-18T00:00:00.000Z' },
    topIssues: ['Women’s safety', 'Road infrastructure', 'Property regularization'],
    strengths: ['Women 45+', 'Party cadre', 'Legacy wards'],
    weakAreas: ['Youth voters', 'New housing sectors'],
    electionHistory: [{ year: 2022, election: 'Punjab Assembly', votes: 28704, voteShare: 26.0, position: 3 }],
  },
  {
    id: 'candidate-3',
    name: 'Harjit Singh',
    initials: 'HS',
    party: 'Jan Lok Alliance',
    partyShort: 'JLA',
    constituency: 'Kharar',
    district: 'SAS Nagar (Mohali)',
    electionYear: 2027,
    support: 18.6,
    winningProbability: 7,
    sentiment: 39,
    trend: 0.4,
    education: 'Graduate',
    profession: 'Agriculturist',
    assets: 12100000,
    liabilities: 900000,
    criminalCases: 0,
    age: 55,
    status: 'monitoring',
    biography: 'A rural organizer whose base is concentrated in agricultural communities and village-level cooperative networks.',
    source: { name: 'Public profile', verifiedAt: '2026-06-12T00:00:00.000Z' },
    topIssues: ['Farm incomes', 'Land acquisition', 'Village roads'],
    strengths: ['Farmers', 'Cooperative members'],
    weakAreas: ['Urban sectors', 'Young professionals'],
    electionHistory: [{ year: 2022, election: 'Punjab Assembly', votes: 14108, voteShare: 12.8, position: 4 }],
  },
];

function serializeCandidate(candidate: Record<string, unknown>) {
  const { _id, __v: _version, ...rest } = candidate;
  return { id: String(_id), ...rest };
}

async function createCandidateFromUserId(userId: string) {
  if (!mongoose.isValidObjectId(userId)) return null;

  const user = await UserModel.findById(userId).lean();
  if (!user?.candidateProfile) return null;

  try {
    const candidate = await CandidateModel.create({
      _id: user._id,
      userId: user._id,
      organizationId: user.organizationId,
      name: user.name,
      normalizedName: user.name.toLowerCase().replace(/\s+/g, ' ').trim(),
      party: user.candidateProfile.party,
      constituency: user.candidateProfile.constituency,
      district: user.candidateProfile.districtCity,
      state: user.candidateProfile.state,
      electionYear: 2027,
      status: 'active',
      criminalCases: 0,
      biography: `${user.name} is setting up a VoteMind candidate workspace for ${user.candidateProfile.constituency}, ${user.candidateProfile.districtCity ?? user.candidateProfile.state}.`,
      source: { name: 'Candidate workspace registration', verifiedAt: new Date() },
    });
    return candidate.toObject();
  } catch (error: unknown) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      return CandidateModel.findById(userId).lean();
    }
    throw error;
  }
}

async function backfillCandidatesFromUsers() {
  const users = await UserModel.find({ roles: 'candidate', status: 'active', candidateProfile: { $exists: true } }).select('_id').lean();
  await Promise.all(users.map((user) => createCandidateFromUserId(String(user._id))));
}

export const candidateRouter = Router();

// Area-specific routes (must come before /:id route)
candidateRouter.get('/area-list/all', asyncHandler(async (request, response) => {
  // Get all unique areas with candidate counts
  const areas = await CandidateModel.aggregate([
    {
      $group: {
        _id: {
          state: '$state',
          district: '$district',
          constituency: '$constituency',
        },
        count: { $sum: 1 },
        candidates: { $push: { name: '$name', party: '$party', id: '$_id' } },
      },
    },
    {
      $sort: { '_id.state': 1, '_id.district': 1, '_id.constituency': 1 },
    },
  ]);

  const formatted = areas.map((area) => ({
    state: area._id.state,
    district: area._id.district,
    constituency: area._id.constituency,
    candidateCount: area.count,
    candidates: area.candidates.slice(0, 5), // Top 5 candidates for preview
  }));

  sendSuccess(response, formatted);
}));

candidateRouter.get('/by-area/search', asyncHandler(async (request, response) => {
  const { state, district, constituency } = request.query;
  const filter: any = {};
  
  if (state) filter.state = { $regex: String(state), $options: 'i' };
  if (district) filter.district = { $regex: String(district), $options: 'i' };
  if (constituency) filter.constituency = { $regex: String(constituency), $options: 'i' };

  const candidates = await CandidateModel.find(filter).sort({ name: 1 }).limit(50).lean();
  
  sendSuccess(response, {
    filter: { state, district, constituency },
    candidateCount: candidates.length,
    candidates: candidates.map((c) => serializeCandidate(c)),
  });
}));

candidateRouter.get('/my-area/current', requireAuth, asyncHandler(async (_request, response) => {
  const userId = response.locals.auth.userId as string;

  if (!mongoose.isValidObjectId(userId)) {
    const previewCandidate = preview[0]!;
    const previewState = 'Punjab';
    const previewAreaCandidates = preview.filter((candidate) =>
      candidate.district === previewCandidate.district
      && candidate.constituency === previewCandidate.constituency
    );
    return sendSuccess(response, {
      state: previewState,
      district: previewCandidate.district,
      constituency: previewCandidate.constituency,
      candidateName: previewCandidate.name,
      party: previewCandidate.party,
      totalCandidatesInArea: previewAreaCandidates.length,
      allCandidates: previewAreaCandidates,
    });
  }

  const [user, candidate] = await Promise.all([
    UserModel.findById(userId).lean(),
    CandidateModel.findOne({ userId }).lean(),
  ]);
  
  if (!candidate) {
    return sendSuccess(response, {
      state: user?.candidateProfile?.state || null,
      district: user?.candidateProfile?.districtCity || null,
      constituency: user?.candidateProfile?.constituency || null,
      candidateName: user?.name ?? response.locals.auth.email,
      message: 'Candidate profile not yet created',
    });
  }

  // Get all candidates in the same area
  const areaCandidates = await CandidateModel.find({
    state: candidate.state,
    district: candidate.district,
    constituency: candidate.constituency,
  }).sort({ name: 1 }).lean();

  sendSuccess(response, {
    state: candidate.state,
    district: candidate.district,
    constituency: candidate.constituency,
    candidateName: candidate.name,
    party: candidate.party,
    totalCandidatesInArea: areaCandidates.length,
    allCandidates: areaCandidates.map((c) => serializeCandidate(c)),
  });
}));

// List all candidates
candidateRouter.get('/', asyncHandler(async (request, response) => {
  const { page, limit, search } = paginationSchema.parse(request.query);
  if (mongoose.connection.readyState !== 1) return sendSuccess(response, preview, 200, paginationMeta(1, limit, preview.length));
  await backfillCandidatesFromUsers();
  const filter = search ? {
    $or: [
      { name: { $regex: search, $options: 'i' } },
      { party: { $regex: search, $options: 'i' } },
      { constituency: { $regex: search, $options: 'i' } },
      { district: { $regex: search, $options: 'i' } },
      { state: { $regex: search, $options: 'i' } },
    ],
  } : {};
  const [data, total] = await Promise.all([
    CandidateModel.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    CandidateModel.countDocuments(filter),
  ]);
  sendSuccess(response, data.map((candidate) => serializeCandidate(candidate)), 200, paginationMeta(page, limit, total));
}));

// Get candidate by ID
candidateRouter.get('/:id', asyncHandler(async (request, response) => {
  const candidateId = request.params.id;

  if (typeof candidateId !== 'string') {
    response.status(404).json({
      success: false,
      error: {
        code: 'CANDIDATE_NOT_FOUND',
        message: 'Candidate was not found',
      },
    });
    return;
  }

  if (mongoose.connection.readyState !== 1) {
    const item = preview.find((candidate) => candidate.id === candidateId);
    if (!item) {
      response.status(404).json({
        success: false,
        error: {
          code: 'CANDIDATE_NOT_FOUND',
          message: 'Candidate was not found',
        },
      });
      return;
    }

    sendSuccess(response, item);
    return;
  }

  if (!mongoose.isValidObjectId(candidateId)) {
    response.status(404).json({
      success: false,
      error: {
        code: 'CANDIDATE_NOT_FOUND',
        message: 'Candidate was not found',
      },
    });
    return;
  }

  const data =
    (await CandidateModel.findById(candidateId).lean()) ??
    (await createCandidateFromUserId(candidateId));

  if (!data) {
    response.status(404).json({
      success: false,
      error: {
        code: 'CANDIDATE_NOT_FOUND',
        message: 'Candidate was not found',
      },
    });
    return;
  }

  sendSuccess(response, serializeCandidate(data));
}));
