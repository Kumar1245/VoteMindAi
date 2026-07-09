export type UserRole = 'citizen' | 'candidate' | 'consultant' | 'admin' | 'media';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
  mobile: string;
  mobileVerificationToken: string;
  party: string;
  constituency: string;
  districtCity: string;
  state: string;
  aadhaarOfflineKycConsent: true;
}

export interface MobileOtpRequestResponse {
  verificationId: string;
  expiresInSeconds: number;
  developmentOtp?: string;
}

export interface MobileOtpVerifyInput {
  mobile: string;
  verificationId: string;
  otp: string;
}

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    organizationId: string;
    email: string;
    name: string;
    roles: UserRole[];
    candidateProfile?: {
      party: string;
      constituency: string;
      districtCity?: string;
      state: string;
    };
    identityVerification?: {
      mobileVerified: boolean;
      aadhaarStatus: 'pending' | 'verified' | 'rejected';
    };
  };
}

export interface Candidate {
  id: string;
  name: string;
  initials?: string;
  party: string;
  partyShort?: string;
  constituency?: string;
  district?: string;
  electionYear?: number;
  support?: number;
  winningProbability?: number;
  sentiment?: number;
  trend?: number;
  education?: string;
  profession?: string;
  assets?: number;
  liabilities?: number;
  criminalCases?: number;
  age?: number;
  status?: 'active' | 'monitoring' | 'inactive';
  biography?: string;
  profileImageUrl?: string;
  source?: { name?: string; url?: string; verifiedAt?: string };
  topIssues?: string[];
  strengths?: string[];
  weakAreas?: string[];
  electionHistory?: Array<{
    year: number;
    election: string;
    votes: number;
    voteShare: number;
    position: number;
  }>;
}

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
  aiPrediction?: {
    provider: 'groq';
    model: string;
    summary: string;
    recommendations: string[];
    caveats: string[];
    supportAdjustment: number;
    winningProbabilityAdjustment: number;
    confidenceAdjustment: number;
    generatedAt: string;
  };
}

export interface CopilotAnswer {
  provider: 'groq';
  model: string;
  answer: string;
  actions: string[];
  caveats: string[];
  generatedAt: string;
}

export interface CopilotStatus {
  provider: 'groq';
  configured: boolean;
  model: string;
  baseUrl: string;
  message: string;
}
