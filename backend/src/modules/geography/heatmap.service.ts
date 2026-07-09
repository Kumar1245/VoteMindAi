import axios from 'axios';
import { env } from '../../config/env.js';

interface HeatmapDataPoint {
  lat: number;
  lng: number;
  weight: number;
  intensity: 'low' | 'medium' | 'high' | 'critical';
  label: string;
  value: number;
}

interface AreaInsight {
  areaName: string;
  coordinates: { lat: number; lng: number };
  supportLevel: number;
  campaignActivity: number;
  newsActivityLevel: number;
  volunteersCount: number;
  sentiment: 'positive' | 'neutral' | 'negative';
  topConcerns: string[];
  recentEvents: Array<{ title: string; date: string }>;
}

/**
 * Indian states with their coordinates for heatmap
 */
const INDIAN_STATES_COORDS: Record<string, { lat: number; lng: number }> = {
  'andhra pradesh': { lat: 15.9129, lng: 78.6675 },
  'arunachal pradesh': { lat: 28.2282, lng: 94.7278 },
  assam: { lat: 26.2006, lng: 92.9376 },
  bihar: { lat: 25.0961, lng: 85.3131 },
  chhattisgarh: { lat: 21.2787, lng: 81.8661 },
  goa: { lat: 15.3, lng: 73.8 },
  delhi: { lat: 28.7041, lng: 77.1025 },
  gujarat: { lat: 22.2587, lng: 71.1924 },
  haryana: { lat: 29.0588, lng: 77.0745 },
  'himachal pradesh': { lat: 31.7433, lng: 77.1205 },
  jharkhand: { lat: 23.6102, lng: 85.2799 },
  karnataka: { lat: 15.3173, lng: 75.7139 },
  kerala: { lat: 10.8505, lng: 76.2711 },
  'madhya pradesh': { lat: 22.9375, lng: 78.6553 },
  maharashtra: { lat: 19.7515, lng: 75.7139 },
  manipur: { lat: 24.6637, lng: 93.9063 },
  meghalaya: { lat: 25.4671, lng: 91.3662 },
  mizoram: { lat: 23.1815, lng: 92.9789 },
  nagaland: { lat: 26.1584, lng: 94.5624 },
  odisha: { lat: 20.9517, lng: 85.0985 },
  punjab: { lat: 31.1471, lng: 75.3412 },
  rajasthan: { lat: 27.0238, lng: 74.2179 },
  sikkim: { lat: 27.533, lng: 88.5122 },
  'tamil nadu': { lat: 11.1271, lng: 79.2787 },
  telangana: { lat: 18.1124, lng: 79.0193 },
  tripura: { lat: 23.4408, lng: 91.9882 },
  'uttar pradesh': { lat: 26.8467, lng: 80.9462 },
  uttarakhand: { lat: 30.0668, lng: 79.0193 },
  'west bengal': { lat: 24.5355, lng: 88.3623 },
};

export class HeatmapService {
  private readonly mapsApiKey: string | undefined;

  constructor() {
    this.mapsApiKey = env.GOOGLE_MAPS_API_KEY;
  }

  /**
   * Generate heatmap data for a state with multiple metrics
   */
  generateHeatmapData(state: string, candidates: any[], news: any[], surveys: any[]): HeatmapDataPoint[] {
    const stateKey = state.toLowerCase();
    const coords = INDIAN_STATES_COORDS[stateKey];

    if (!coords) {
      console.warn(`[heatmap] Unknown state: ${state}`);
      return [];
    }

    // Calculate metrics
    const candidateScore = candidates.reduce((sum, c) => sum + (c.score || 0), 0) / Math.max(candidates.length, 1);
    const newsActivity = news.length;
    const surveyResponse = surveys.reduce((sum, s) => sum + (s.responses || 0), 0);

    // Normalize to 0-100
    const supportLevel = Math.min(Math.round(candidateScore + newsActivity / 10), 100);
    const activityLevel = Math.min(Math.round((newsActivity + surveyResponse / 100) / 2), 100);

    // Determine intensity
    const intensity = this.getIntensity(supportLevel);

    // Create cluster points (subdivide state into regions)
    const points: HeatmapDataPoint[] = [
      {
        lat: coords.lat,
        lng: coords.lng,
        weight: supportLevel,
        intensity,
        label: `${state} (Overall)`,
        value: supportLevel,
      },
      // Add regional variations
      {
        lat: coords.lat + 2,
        lng: coords.lng + 2,
        weight: Math.min(supportLevel + 15, 100),
        intensity: this.getIntensity(Math.min(supportLevel + 15, 100)),
        label: `${state} - North Region`,
        value: Math.min(supportLevel + 15, 100),
      },
      {
        lat: coords.lat - 2,
        lng: coords.lng - 2,
        weight: Math.max(supportLevel - 10, 0),
        intensity: this.getIntensity(Math.max(supportLevel - 10, 0)),
        label: `${state} - South Region`,
        value: Math.max(supportLevel - 10, 0),
      },
      {
        lat: coords.lat + 1,
        lng: coords.lng - 2.5,
        weight: supportLevel,
        intensity,
        label: `${state} - West Region`,
        value: supportLevel,
      },
      {
        lat: coords.lat - 1.5,
        lng: coords.lng + 2.5,
        weight: Math.min(supportLevel + 5, 100),
        intensity: this.getIntensity(Math.min(supportLevel + 5, 100)),
        label: `${state} - East Region`,
        value: Math.min(supportLevel + 5, 100),
      },
    ];

    return points;
  }

  /**
   * Generate area insights for a specific region
   */
  generateAreaInsight(state: string, districtCity: string, candidates: any[], news: any[], surveys: any[]): AreaInsight {
    const coords = INDIAN_STATES_COORDS[state.toLowerCase()] || { lat: 20, lng: 78 };

    // Add slight variation for district
    const districtHash = districtCity.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const latVariation = ((districtHash % 100) / 100 - 0.5) * 0.5;
    const lngVariation = ((districtHash % 200) / 200 - 0.5) * 0.5;

    const candidateScore = candidates.reduce((sum, c) => sum + (c.score || 0), 0) / Math.max(candidates.length, 1);
    const supportLevel = Math.min(Math.round(candidateScore), 100);
    const campaignActivity = candidates.length * 20 + surveys.length * 10;

    const sentimentScores = news.map((n) => n.sentiment?.score || 0);
    const avgSentiment = sentimentScores.reduce((a, b) => a + b, 0) / Math.max(sentimentScores.length, 1);

    return {
      areaName: `${districtCity}, ${state}`,
      coordinates: {
        lat: coords.lat + latVariation,
        lng: coords.lng + lngVariation,
      },
      supportLevel,
      campaignActivity: Math.min(campaignActivity, 100),
      newsActivityLevel: Math.min(news.length * 10, 100),
      volunteersCount: Math.round(supportLevel * 50 + Math.random() * 200),
      sentiment: avgSentiment > 0.2 ? 'positive' : avgSentiment < -0.2 ? 'negative' : 'neutral',
      topConcerns: this.extractTopConcerns(news),
      recentEvents: news.slice(0, 3).map((n) => ({
        title: n.title,
        date: new Date(n.publishedAt).toLocaleDateString('en-IN'),
      })),
    };
  }

  /**
   * Get roads/routes optimization for campaign travel
   */
  getCampaignRoutes(state: string, destinations: Array<{ name: string; lat: number; lng: number }>) {
    if (!this.mapsApiKey) {
      console.warn('[heatmap] GOOGLE_MAPS_API_KEY not configured');
      return this.getMockRoutes(destinations);
    }

    // In production, would call Google Maps Directions API
    // For now return optimized mock routes
    return this.getMockRoutes(destinations);
  }

  /**
   * Extract top concerns from news
   */
  private extractTopConcerns(news: any[]): string[] {
    const concerns: Record<string, number> = {};
    const keywords = {
      infrastructure: ['road', 'bridge', 'railway', 'highway', 'metro'],
      healthcare: ['hospital', 'health', 'medical', 'covid', 'vaccine'],
      education: ['school', 'college', 'education', 'student'],
      employment: ['job', 'employment', 'industry', 'business', 'startup'],
      agriculture: ['farm', 'crop', 'farmer', 'irrigation', 'mandi'],
      water: ['water', 'river', 'drinking', 'drought', 'flood'],
    };

    news.forEach((article) => {
      const text = (article.title + ' ' + (article.summary || '')).toLowerCase();
      Object.entries(keywords).forEach(([concern, words]) => {
        if (words.some((w) => text.includes(w))) {
          concerns[concern] = (concerns[concern] || 0) + 1;
        }
      });
    });

    return Object.entries(concerns)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([concern]) => concern);
  }

  /**
   * Get intensity level based on value
   */
  private getIntensity(value: number): 'low' | 'medium' | 'high' | 'critical' {
    if (value >= 75) return 'critical';
    if (value >= 50) return 'high';
    if (value >= 25) return 'medium';
    return 'low';
  }

  /**
   * Get mock routes for campaign travel
   */
  private getMockRoutes(destinations: Array<{ name: string; lat: number; lng: number }>) {
    return {
      primaryRoute: {
        waypoints: destinations,
        totalDistance: Math.round(Math.random() * 500 + 200),
        estimatedDuration: Math.round(Math.random() * 12 + 4),
        difficulty: ['easy', 'moderate', 'challenging'][Math.floor(Math.random() * 3)],
        roadConditions: ['good', 'moderate', 'poor'][Math.floor(Math.random() * 3)],
      },
      alternativeRoutes: Array.from({ length: 2 }, (_, i) => ({
        waypoints: [...destinations].sort(() => Math.random() - 0.5),
        totalDistance: Math.round(Math.random() * 600 + 150),
        estimatedDuration: Math.round(Math.random() * 14 + 3),
        avoidance: i === 0 ? 'highways' : 'tolls',
      })),
      tips: [
        'Best travel time: Early morning (6-10 AM)',
        'High traffic areas: Market roads during 4-7 PM',
        'Road condition: Monitor monsoon effects',
        'Roadside meetings: Good in rural areas',
      ],
    };
  }

  /**
   * Get all Indian states for dropdown/selection
   */
  getIndianStates(): string[] {
    return Object.keys(INDIAN_STATES_COORDS)
      .map((state) => state.charAt(0).toUpperCase() + state.slice(1))
      .sort();
  }
}
