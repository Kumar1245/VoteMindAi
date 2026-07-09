import { useEffect, useState } from 'react';
import { AlertCircle, MapPin, Clock, Zap } from 'lucide-react';

interface Route {
  waypoints: Array<{ name: string; lat: number; lng: number }>;
  totalDistance: number;
  estimatedDuration: number;
  difficulty: string;
  roadConditions: string;
}

interface CampaignRoutesData {
  state: string;
  routes: {
    primaryRoute: Route;
    alternativeRoutes: Route[];
    tips: string[];
  };
  destinationCount: number;
}

export function CampaignRoutesOptimizer({ state }: { state: string }) {
  const [routeData, setRouteData] = useState<CampaignRoutesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRoutes = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/v1/geographies/campaign-routes?state=${encodeURIComponent(state)}`);

        if (!response.ok) {
          throw new Error('Failed to fetch campaign routes');
        }

        const data = await response.json();
        setRouteData(data.data);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        console.error('[routes] Error:', message);
      } finally {
        setLoading(false);
      }
    };

    fetchRoutes();
  }, [state]);

  if (loading) {
    return (
      <div className="flex items-center justify-center w-full h-64 bg-gray-100 rounded-lg">
        <p className="text-gray-600">Optimizing routes...</p>
      </div>
    );
  }

  if (error || !routeData) {
    return (
      <div className="flex items-start gap-3 w-full p-4 bg-red-50 rounded-lg border border-red-200">
        <AlertCircle className="w-5 h-5 text-red-600 mt-1 flex-shrink-0" />
        <div>
          <p className="text-red-600 font-semibold">Route Optimization Failed</p>
          <p className="text-red-500 text-sm">{error || 'Unable to load campaign routes'}</p>
        </div>
      </div>
    );
  }

  const route = selectedRoute === 0 ? routeData.routes.primaryRoute : routeData.routes.alternativeRoutes[selectedRoute - 1];

  return (
    <div className="w-full space-y-6">
      {/* Route Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          onClick={() => setSelectedRoute(0)}
          className={`p-4 rounded-lg border-2 transition-all ${
            selectedRoute === 0
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <h4 className="font-semibold text-gray-900">Primary Route</h4>
          <p className="text-sm text-gray-600 mt-1">Recommended for coverage</p>
        </button>

        {routeData.routes.alternativeRoutes.map((_, index) => (
          <button
            key={index}
            onClick={() => setSelectedRoute(index + 1)}
            className={`p-4 rounded-lg border-2 transition-all ${
              selectedRoute === index + 1
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <h4 className="font-semibold text-gray-900">Alternative Route {index + 1}</h4>
            <p className="text-sm text-gray-600 mt-1">
              {routeData.routes.alternativeRoutes[index].avoidance && `Avoids ${routeData.routes.alternativeRoutes[index].avoidance}`}
            </p>
          </button>
        ))}
      </div>

      {/* Route Details */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">
          {selectedRoute === 0 ? 'Primary Route' : `Alternative Route ${selectedRoute}`} Details
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-600">Distance</p>
              <p className="text-xl font-semibold text-gray-900">{route.totalDistance} km</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-600">Duration</p>
              <p className="text-xl font-semibold text-gray-900">{route.estimatedDuration} hrs</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-orange-600 mt-1 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-600">Difficulty</p>
              <p className="text-xl font-semibold text-gray-900 capitalize">{route.difficulty}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Zap className="w-5 h-5 text-red-600 mt-1 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-600">Road Status</p>
              <p className="text-xl font-semibold text-gray-900 capitalize">{route.roadConditions}</p>
            </div>
          </div>
        </div>

        {/* Waypoints */}
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-3">Campaign Stops ({route.waypoints.length})</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {route.waypoints.map((waypoint, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 text-sm font-semibold flex-shrink-0">
                  {index + 1}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{waypoint.name}</p>
                  <p className="text-sm text-gray-600">{waypoint.lat.toFixed(3)}°, {waypoint.lng.toFixed(3)}°</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tips */}
      {routeData.routes.tips.length > 0 && (
        <div className="bg-blue-50 rounded-lg border border-blue-200 p-6">
          <h4 className="font-semibold text-gray-900 mb-3">Campaign Tips</h4>
          <ul className="space-y-2">
            {routeData.routes.tips.map((tip, index) => (
              <li key={index} className="flex items-start gap-3 text-gray-700">
                <span className="w-2 h-2 rounded-full bg-blue-600 mt-2 flex-shrink-0" />
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Summary */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
        <h4 className="font-semibold mb-2">Campaign Coverage Summary</h4>
        <p className="text-blue-100">
          This route covers {routeData.destinationCount} destinations across {routeData.state}. 
          Total distance: {routeData.routes.primaryRoute.totalDistance} km, 
          Estimated time: {routeData.routes.primaryRoute.estimatedDuration} hours.
        </p>
      </div>
    </div>
  );
}
