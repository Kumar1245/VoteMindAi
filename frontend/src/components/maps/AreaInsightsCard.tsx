import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, AlertCircle, MapPin } from 'lucide-react';

interface AreaInsightData {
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

export function AreaInsightsCard({ state, districtCity }: { state: string; districtCity?: string }) {
  const [insights, setInsights] = useState<AreaInsightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ state, ...(districtCity && { districtCity }) });
        const response = await fetch(`/api/v1/geographies/area-insights?${params}`);

        if (!response.ok) {
          throw new Error('Failed to fetch area insights');
        }

        const data = await response.json();
        setInsights(data.data);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        console.error('[insights] Error:', message);
      } finally {
        setLoading(false);
      }
    };

    fetchInsights();
  }, [state, districtCity]);

  if (loading) {
    return (
      <div className="flex items-center justify-center w-full h-64 bg-gray-100 rounded-lg">
        <p className="text-gray-600">Loading area insights...</p>
      </div>
    );
  }

  if (error || !insights) {
    return (
      <div className="flex items-start gap-3 w-full p-4 bg-red-50 rounded-lg border border-red-200">
        <AlertCircle className="w-5 h-5 text-red-600 mt-1 flex-shrink-0" />
        <div>
          <p className="text-red-600 font-semibold">Failed to Load Area Insights</p>
          <p className="text-red-500 text-sm">{error || 'Unable to fetch insights'}</p>
        </div>
      </div>
    );
  }

  const getSentimentColor = (sentiment: string) => {
    const colors: Record<string, string> = {
      positive: 'bg-green-100 text-green-800',
      neutral: 'bg-gray-100 text-gray-800',
      negative: 'bg-red-100 text-red-800',
    };
    return colors[sentiment] || 'bg-gray-100 text-gray-800';
  };

  const getSentimentIcon = (sentiment: string) => {
    if (sentiment === 'positive') return <TrendingUp className="w-4 h-4" />;
    if (sentiment === 'negative') return <TrendingDown className="w-4 h-4" />;
    return null;
  };

  const getMetricColor = (value: number) => {
    if (value >= 75) return 'text-green-600 bg-green-100';
    if (value >= 50) return 'text-blue-600 bg-blue-100';
    if (value >= 25) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">{insights.areaName}</h2>
            <p className="text-blue-100">
              📍 {insights.coordinates.lat.toFixed(2)}°, {insights.coordinates.lng.toFixed(2)}°
            </p>
          </div>
          <div className={`px-4 py-2 rounded-full font-semibold flex items-center gap-2 ${getSentimentColor(insights.sentiment)}`}>
            {getSentimentIcon(insights.sentiment)}
            {insights.sentiment.charAt(0).toUpperCase() + insights.sentiment.slice(1)}
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600 mb-2">Support Level</p>
          <div className="flex items-end gap-2">
            <div className={`text-3xl font-bold ${getMetricColor(insights.supportLevel)}`}>
              {insights.supportLevel}%
            </div>
          </div>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${
                insights.supportLevel >= 75
                  ? 'bg-green-500'
                  : insights.supportLevel >= 50
                    ? 'bg-blue-500'
                    : insights.supportLevel >= 25
                      ? 'bg-orange-500'
                      : 'bg-red-500'
              }`}
              style={{ width: `${insights.supportLevel}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600 mb-2">Campaign Activity</p>
          <div className="flex items-end gap-2">
            <div className={`text-3xl font-bold ${getMetricColor(insights.campaignActivity)}`}>
              {insights.campaignActivity}%
            </div>
          </div>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div
              className="h-2 rounded-full bg-blue-500"
              style={{ width: `${insights.campaignActivity}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600 mb-2">News Activity</p>
          <div className="flex items-end gap-2">
            <div className={`text-3xl font-bold ${getMetricColor(insights.newsActivityLevel)}`}>
              {insights.newsActivityLevel}%
            </div>
          </div>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div
              className="h-2 rounded-full bg-purple-500"
              style={{ width: `${insights.newsActivityLevel}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600 mb-2">Volunteers</p>
          <p className="text-3xl font-bold text-indigo-600">{insights.volunteersCount}</p>
          <p className="text-sm text-gray-500 mt-2">active members</p>
        </div>
      </div>

      {/* Top Concerns */}
      {insights.topConcerns.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-600" />
            Top Concerns in This Area
          </h3>
          <div className="flex flex-wrap gap-2">
            {insights.topConcerns.map((concern, index) => (
              <span
                key={index}
                className="px-4 py-2 bg-orange-50 text-orange-700 rounded-full text-sm font-medium border border-orange-200"
              >
                {concern.charAt(0).toUpperCase() + concern.slice(1)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent Events */}
      {insights.recentEvents.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            Recent Events
          </h3>
          <div className="space-y-3">
            {insights.recentEvents.map((event, index) => (
              <div key={index} className="flex gap-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 text-blue-600 text-sm font-semibold flex-shrink-0">
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 line-clamp-2">{event.title}</p>
                  <p className="text-sm text-gray-600 mt-1">{event.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
