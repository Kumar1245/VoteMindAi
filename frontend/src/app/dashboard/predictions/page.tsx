'use client';

import { useEffect, useState } from 'react';
import { AreaHeatmapMap, AreaInsightsCard } from '@/components/maps';
import { MapPin } from 'lucide-react';

interface State {
  label: string;
  value: string;
}

export default function PredictionsPage() {
  const [states, setStates] = useState<State[]>([]);
  const [selectedState, setSelectedState] = useState<string>('Punjab');
  const [loadingStates, setLoadingStates] = useState(true);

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
        <h1 className="text-3xl font-bold text-gray-900">Election Predictions</h1>
        <p className="text-gray-600 mt-2">AI-powered election forecasts with regional heatmaps and insights.</p>
      </div>

      {/* State Selection */}
      <div className="bg-white rounded-lg shadow p-6">
        <label className="block text-sm font-semibold text-gray-900 mb-3">
          <MapPin className="w-4 h-4 inline mr-2" />
          Select State for Predictions
        </label>
        <select
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="w-full md:w-64 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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

      {/* Main Content */}
      {!selectedState ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-lg shadow">
          <MapPin className="w-12 h-12 text-gray-400 mb-4" />
          <p className="text-gray-600 text-lg font-semibold">Please select a state to view predictions</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Heatmap */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Regional Heatmap</h2>
            <p className="text-gray-600 mb-4">Support levels and campaign activity across {selectedState}</p>
            <AreaHeatmapMap state={selectedState} />
          </div>

          {/* Insights */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">State Insights</h2>
            <p className="text-gray-600 mb-4">Detailed metrics and sentiment analysis for {selectedState}</p>
            <AreaInsightsCard state={selectedState} />
          </div>
        </div>
      )}
    </div>
  );
}
