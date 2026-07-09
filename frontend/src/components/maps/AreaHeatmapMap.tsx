import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

declare global {
  interface Window {
    google: any;
  }
}

interface HeatmapPoint {
  lat: number;
  lng: number;
  weight: number;
  intensity: 'low' | 'medium' | 'high' | 'critical';
  label: string;
  value: number;
}

interface HeatmapData {
  state: string;
  districtCity: string | null;
  heatmapPoints: HeatmapPoint[];
  googleMapsEnabled: boolean;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
}

function getColorForIntensity(intensity: string): string {
  const colors: Record<string, string> = {
    low: '#4CAF50',
    medium: '#FFC107',
    high: '#FF9800',
    critical: '#F44336',
  };
  return colors[intensity] || '#999999';
}

export function AreaHeatmapMap({ state, districtCity }: { state: string; districtCity?: string }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const heatmapLayer = useRef<any>(null);
  const [heatmapData, setHeatmapData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapsReady, setMapsReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.google?.maps) {
      setMapsReady(true);
      return;
    }

    const interval = window.setInterval(() => {
      if (window.google?.maps) {
        setMapsReady(true);
        window.clearInterval(interval);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, []);

  // Fetch heatmap data
  useEffect(() => {
    const fetchHeatmapData = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ state, ...(districtCity && { districtCity }) });
        const response = await api.get<{ data: HeatmapData }>(`/geographies/heatmap/data?${params}`);
        setHeatmapData(response.data.data);
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        console.error('[heatmap] Error:', message);
      } finally {
        setLoading(false);
      }
    };

    fetchHeatmapData();
  }, [state, districtCity]);

  // Initialize and update map
  useEffect(() => {
    if (!mapRef.current || !heatmapData || !mapsReady) return;

    try {
      // Initialize map if not already done
      if (!mapInstance.current) {
        mapInstance.current = new window.google.maps.Map(mapRef.current, {
          zoom: 6,
          center: { lat: 20, lng: 78.5 },
          mapTypeId: 'roadmap',
          styles: [
            {
              featureType: 'all',
              elementType: 'labels.text.fill',
              stylers: [{ color: '#616161' }],
            },
          ],
        });
      }

      // Clear existing markers and circles
      if (heatmapLayer.current && Array.isArray(heatmapLayer.current)) {
        heatmapLayer.current.forEach((marker: any) => marker.setMap(null));
      }
      heatmapLayer.current = [];

      // Add circles and markers for intensity visualization (alternative to deprecated HeatmapLayer)
      heatmapData.heatmapPoints.forEach((point) => {
        const color = getColorForIntensity(point.intensity);
        const radius = Math.max(5000, point.weight * 1000); // Circle radius in meters

        // Add circle overlay for heat visualization
        const circle = new window.google.maps.Circle({
          center: { lat: point.lat, lng: point.lng },
          radius: radius,
          map: mapInstance.current,
          fillColor: color,
          fillOpacity: 0.25,
          strokeColor: color,
          strokeOpacity: 0.7,
          strokeWeight: 2,
        });

        heatmapLayer.current.push(circle);

        // Add marker for the data point
        const marker = new window.google.maps.Marker({
          position: { lat: point.lat, lng: point.lng },
          map: mapInstance.current,
          title: point.label,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: Math.max(6, point.weight / 15),
            fillColor: color,
            fillOpacity: 0.9,
            strokeColor: '#fff',
            strokeWeight: 2,
          },
        });

        heatmapLayer.current.push(marker);

        // Add info window on marker click
        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="padding: 10px; font-family: Arial, sans-serif;">
              <h3 style="margin: 0 0 8px 0; color: #333;">${point.label}</h3>
              <p style="margin: 4px 0; color: #666;"><strong>Support Level:</strong> ${point.value}%</p>
              <p style="margin: 4px 0; color: #666;"><strong>Intensity:</strong> <span style="color: ${color}; font-weight: bold;">${point.intensity.toUpperCase()}</span></p>
            </div>
          `,
        });

        marker.addListener('click', () => {
          infoWindow.open(mapInstance.current, marker);
        });
      });

      // Set bounds
      if (heatmapData.bounds) {
        const bounds = new window.google.maps.LatLngBounds(
          { lat: heatmapData.bounds.south, lng: heatmapData.bounds.west },
          { lat: heatmapData.bounds.north, lng: heatmapData.bounds.east }
        );
        mapInstance.current.fitBounds(bounds);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Map initialization error';
      console.error('[heatmap] Map error:', message);
      setError(message);
    }
  }, [heatmapData, mapsReady]);

  if (loading) {
    return (
      <div className="flex items-center justify-center w-full h-96 bg-gray-100 rounded-lg">
        <p className="text-gray-600">Loading heatmap...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center w-full h-96 bg-red-50 rounded-lg border border-red-200">
        <p className="text-red-600">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {mapsReady ? (
        <div ref={mapRef} className="w-full h-96 rounded-lg shadow-lg" />
      ) : (
        <div className="flex h-96 w-full items-center justify-center rounded-lg bg-gray-100 p-6 text-gray-600 shadow-lg">
          Google Maps is not configured for this environment.
        </div>
      )}
      
      <div className="mt-4 p-4 bg-white rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-3">{heatmapData?.state} - Area Insights</h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-green-500" />
            <span className="text-sm">Low Activity</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-yellow-500" />
            <span className="text-sm">Medium Activity</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-500" />
            <span className="text-sm">High Activity</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-red-500" />
            <span className="text-sm">Critical Activity</span>
          </div>
        </div>
      </div>
    </div>
  );
}
