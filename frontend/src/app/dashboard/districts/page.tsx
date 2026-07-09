'use client';

import { useEffect, useState } from 'react';
import { AreaHeatmapMap, AreaInsightsCard, CampaignRoutesOptimizer } from '@/components/maps';
import { Loader2, MapPin } from 'lucide-react';

interface State {
  label: string;
  value: string;
}

export default function DistrictsPage() {
  const [states, setStates] = useState<State[]>([]);
  const [selectedState, setSelectedState] = useState<string>('Punjab');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [loadingStates, setLoadingStates] = useState(true);
  const [activeTab, setActiveTab] = useState<'heatmap' | 'insights' | 'routes'>('heatmap');

  // Fetch states list
  useEffect(() => {
    const fetchStates = async () => {
      try {
        setLoadingStates(true);
        const response = await fetch('/api/v1/geographies/states/list');
        if (!response.ok) throw new Error('Failed to fetch states');
        
        const data = await response.json();
        const statesList = (data.data || []).map((state: string) => ({
          label: state,
          value: state.toLowerCase(),
        }));
        setStates(statesList);
      } catch (error) {
        console.error('Failed to load states:', error);
        // Set default states if API fails
        setStates([
          { label: 'Punjab', value: 'Punjab' },
          { label: 'Uttar Pradesh', value: 'Uttar Pradesh' },
          { label: 'Maharashtra', value: 'Maharashtra' },
          { label: 'Bihar', value: 'Bihar' },
          { label: 'Delhi', value: 'Delhi' },
        ]);
      } finally {
        setLoadingStates(false);
      }
    };

    fetchStates();
  }, []);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Constituency Atlas</h1>
        <p className="text-gray-600 mt-2">Move from state to district, constituency, ward, and village-level intelligence.</p>
      </div>

      {/* State & District Selection */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              <MapPin className="w-4 h-4 inline mr-2" />
              Select State
            </label>
            <select
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedDistrict(''); // Reset district when state changes
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loadingStates}
            >
              {loadingStates ? (
                <option>Loading states...</option>
              ) : (
                <>
                  <option value="">-- Select a state --</option>
                  {states.map((state) => (
                    <option key={state.value} value={state.label}>
                      {state.label}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              <MapPin className="w-4 h-4 inline mr-2" />
              District/City (Optional)
            </label>
            <input
              type="text"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              placeholder="Enter district or city name..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('heatmap')}
          className={`px-6 py-3 font-semibold border-b-2 transition-colors ${
            activeTab === 'heatmap'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          📍 Area Heatmap
        </button>
        <button
          onClick={() => setActiveTab('insights')}
          className={`px-6 py-3 font-semibold border-b-2 transition-colors ${
            activeTab === 'insights'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          📊 Area Insights
        </button>
        <button
          onClick={() => setActiveTab('routes')}
          className={`px-6 py-3 font-semibold border-b-2 transition-colors ${
            activeTab === 'routes'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          🛣️ Campaign Routes
        </button>
      </div>

      {/* Content */}
      <div className="bg-white rounded-lg shadow p-6">
        {!selectedState ? (
          <div className="flex flex-col items-center justify-center py-16">
            <MapPin className="w-12 h-12 text-gray-400 mb-4" />
            <p className="text-gray-600 text-lg font-semibold">Please select a state to view data</p>
          </div>
        ) : (
          <>
            {activeTab === 'heatmap' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Area Heatmap</h2>
                  <p className="text-gray-600">Support levels and campaign activity across regions</p>
                </div>
                <AreaHeatmapMap state={selectedState} districtCity={selectedDistrict || undefined} />
              </div>
            )}

            {activeTab === 'insights' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Area Insights</h2>
                  <p className="text-gray-600">Detailed metrics, sentiment, and local concerns</p>
                </div>
                <AreaInsightsCard state={selectedState} districtCity={selectedDistrict || undefined} />
              </div>
            )}

            {activeTab === 'routes' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Campaign Routes</h2>
                  <p className="text-gray-600">Optimized travel paths for campaign tours</p>
                </div>
                <CampaignRoutesOptimizer state={selectedState} />
              </div>
            )}
          </>
        )}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
          <h3 className="font-semibold text-blue-900 mb-2">📊 District Comparison</h3>
          <p className="text-sm text-blue-800">Compare metrics across multiple districts and constituencies</p>
        </div>
        <div className="bg-purple-50 rounded-lg border border-purple-200 p-4">
          <h3 className="font-semibold text-purple-900 mb-2">🔥 Issue Heatmaps</h3>
          <p className="text-sm text-purple-800">Visualize local concerns and trending topics by area</p>
        </div>
        <div className="bg-green-50 rounded-lg border border-green-200 p-4">
          <h3 className="font-semibold text-green-900 mb-2">👥 Demographic Segments</h3>
          <p className="text-sm text-green-800">Understand population composition and voter profiles</p>
        </div>
      </div>
    </div>
  );
}
