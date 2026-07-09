'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, MapPin, Users } from 'lucide-react';

declare global {
  interface Window {
    google: any;
  }
}

interface AreaCandidate {
  id: string;
  name: string;
  party: string;
}

interface AreaData {
  state: string;
  district: string | null;
  constituency: string | null;
  candidateName: string;
  party?: string;
  totalCandidatesInArea: number;
  allCandidates: AreaCandidate[];
}

interface AreaOption {
  state: string;
  district: string | null;
  constituency: string | null;
  candidateCount: number;
}

const INDIAN_STATE_COORDS: Record<string, { lat: number; lng: number }> = {
  'andhra pradesh': { lat: 15.9129, lng: 78.6675 },
  'arunachal pradesh': { lat: 28.2180, lng: 94.7278 },
  'assam': { lat: 26.2006, lng: 92.9376 },
  'bihar': { lat: 25.0961, lng: 85.3131 },
  'chhattisgarh': { lat: 21.2787, lng: 81.8661 },
  'delhi': { lat: 28.7041, lng: 77.1025 },
  'goa': { lat: 15.2993, lng: 73.8243 },
  'gujarat': { lat: 22.2587, lng: 71.1924 },
  'haryana': { lat: 29.0588, lng: 77.0745 },
  'himachal pradesh': { lat: 31.7433, lng: 77.1205 },
  'jharkhand': { lat: 23.6102, lng: 85.2799 },
  'karnataka': { lat: 15.3173, lng: 75.7139 },
  'kerala': { lat: 10.8505, lng: 76.2711 },
  'madhya pradesh': { lat: 22.9375, lng: 78.6553 },
  'maharashtra': { lat: 19.7515, lng: 75.7139 },
  'manipur': { lat: 24.6637, lng: 93.9063 },
  'meghalaya': { lat: 25.4670, lng: 91.3662 },
  'mizoram': { lat: 23.1645, lng: 92.9376 },
  'nagaland': { lat: 26.1584, lng: 94.5624 },
  'odisha': { lat: 20.9517, lng: 85.0985 },
  'punjab': { lat: 31.1471, lng: 75.3412 },
  'rajasthan': { lat: 27.0238, lng: 74.2179 },
  'sikkim': { lat: 27.5330, lng: 88.5122 },
  'tamil nadu': { lat: 11.1271, lng: 78.6569 },
  'telangana': { lat: 18.1124, lng: 79.0193 },
  'tripura': { lat: 23.4408, lng: 91.9882 },
  'uttar pradesh': { lat: 26.8467, lng: 80.9462 },
  'uttarakhand': { lat: 30.0668, lng: 79.0193 },
  'west bengal': { lat: 24.4272, lng: 88.3953 },
};

export function CandidateAreaMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [areaData, setAreaData] = useState<AreaData | null>(null);
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedArea, setSelectedArea] = useState<AreaOption | null>(null);
  const [filteredAreas, setFilteredAreas] = useState<AreaOption[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  // Fetch all areas on mount
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const response = await fetch('/api/v1/candidates/area-list/all');
        if (!response.ok) throw new Error('Failed to fetch areas');
        const data = await response.json();
        setAreas(data.data || []);
      } catch (err) {
        console.error('Failed to load areas:', err);
      }
    };

    fetchAreas();
  }, []);

  // Load logged-in candidate's area
  useEffect(() => {
    const fetchMyArea = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/v1/candidates/my-area/current');
        if (!response.ok) throw new Error('Failed to fetch your area');
        const data = await response.json();
        setAreaData(data.data);
        
        // Pre-select the user's area
        const userArea = areas.find((a) =>
          a.state === data.data.state &&
          a.district === data.data.district &&
          a.constituency === data.data.constituency
        );
        if (userArea) setSelectedArea(userArea);
      } catch (err) {
        console.error('Failed to load your area:', err);
      } finally {
        setLoading(false);
      }
    };

    if (areas.length > 0) {
      fetchMyArea();
    }
  }, [areas]);

  // Handle area search and selection
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setShowDropdown(true);

    const filtered = areas.filter((area) => {
      const searchLower = value.toLowerCase();
      return (
        (area.state?.toLowerCase().includes(searchLower)) ||
        (area.district?.toLowerCase().includes(searchLower)) ||
        (area.constituency?.toLowerCase().includes(searchLower))
      );
    });

    setFilteredAreas(filtered.slice(0, 10)); // Show top 10 matches
  };

  const handleSelectArea = async (area: AreaOption) => {
    setSelectedArea(area);
    setSearchInput(`${area.constituency ? area.constituency + ', ' : ''}${area.district || ''}${area.district ? ', ' : ''}${area.state}`);
    setShowDropdown(false);

    try {
      setLoading(true);
      const params = new URLSearchParams({
        state: area.state || '',
        district: area.district || '',
        constituency: area.constituency || '',
      });
      const response = await fetch(`/api/v1/candidates/by-area/search?${params}`);
      if (!response.ok) throw new Error('Failed to fetch candidates');
      const data = await response.json();
      setAreaData(data.data);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load candidates';
      setError(message);
      console.error('[candidate-area] Error:', message);
    } finally {
      setLoading(false);
    }
  };

  // Initialize and update map
  useEffect(() => {
    if (!mapRef.current || !areaData || !window.google) return;

    try {
      // Initialize map if not already done
      if (!mapInstance.current) {
        mapInstance.current = new window.google.maps.Map(mapRef.current, {
          zoom: 10,
          center: { lat: 20, lng: 78.5 },
          mapTypeId: 'roadmap',
        });
      }

      // Clear existing markers
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];

      // Add markers for each candidate
      const candidates = areaData.allCandidates || [];
      candidates.forEach((candidate, index) => {
        // Randomize position slightly around the area center
        const stateCoords = INDIAN_STATE_COORDS[areaData.state.toLowerCase()] || { lat: 20, lng: 78.5 };
        const lat = stateCoords.lat + (Math.random() - 0.5) * 0.5;
        const lng = stateCoords.lng + (Math.random() - 0.5) * 0.5;

        const marker = new window.google.maps.Marker({
          position: { lat, lng },
          map: mapInstance.current,
          title: candidate.name,
          label: {
            text: String(index + 1),
            color: '#fff',
            fontSize: '12px',
          },
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: '#2563eb',
            fillOpacity: 0.8,
            strokeColor: '#fff',
            strokeWeight: 2,
          },
        });

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="padding: 10px; font-family: Arial, sans-serif; min-width: 200px;">
              <h4 style="margin: 0 0 8px 0; color: #1e40af;">${candidate.name}</h4>
              <p style="margin: 4px 0; color: #666;"><strong>Party:</strong> ${candidate.party}</p>
              <p style="margin: 4px 0; color: #666;"><strong>Area:</strong> ${areaData.constituency || areaData.district || areaData.state}</p>
            </div>
          `,
        });

        marker.addListener('click', () => {
          infoWindow.open(mapInstance.current, marker);
        });

        markersRef.current.push(marker);
      });

      // Center map on the state
      const stateCoords = INDIAN_STATE_COORDS[areaData.state.toLowerCase()] || { lat: 20, lng: 78.5 };
      mapInstance.current.setCenter(stateCoords);
      mapInstance.current.setZoom(9);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Map initialization error';
      console.error('[candidate-area] Map error:', message);
      setError(message);
    }
  }, [areaData]);

  if (loading && !areaData) {
    return (
      <div className="flex items-center justify-center w-full h-96 bg-gray-100 rounded-lg">
        <p className="text-gray-600">Loading candidate area map...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search by state, district, or constituency..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => setShowDropdown(true)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Dropdown */}
        {showDropdown && filteredAreas.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-64 overflow-y-auto">
            {filteredAreas.map((area, idx) => (
              <button
                key={idx}
                onClick={() => handleSelectArea(area)}
                className="w-full text-left px-4 py-2 hover:bg-blue-50 border-b border-gray-200 last:border-b-0 transition"
              >
                <div className="font-medium text-gray-800">{area.constituency || area.district || area.state}</div>
                <div className="text-sm text-gray-500">{area.state}</div>
                <div className="text-xs text-gray-400">{area.candidateCount} candidates</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600 text-sm">Error: {error}</p>
        </div>
      )}

      {/* Map */}
      <div className="w-full h-96 rounded-lg shadow-lg bg-gray-100">
        <div ref={mapRef} className="w-full h-full rounded-lg" />
      </div>

      {/* Candidates List */}
      {areaData && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="text-blue-600" size={20} />
            <h3 className="text-lg font-semibold">
              {areaData.constituency || areaData.district || areaData.state}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-gray-600 text-sm">Total Candidates</p>
              <p className="text-2xl font-bold text-blue-600">{areaData.totalCandidatesInArea}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-gray-600 text-sm">Your Name</p>
              <p className="text-lg font-semibold text-green-700">{areaData.candidateName}</p>
            </div>
            {areaData.party && (
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Your Party</p>
                <p className="text-lg font-semibold text-purple-700">{areaData.party}</p>
              </div>
            )}
          </div>

          {/* Candidates Grid */}
          <div className="flex items-center gap-2 mb-3">
            <Users className="text-gray-600" size={18} />
            <h4 className="font-semibold text-gray-800">Candidates in This Area</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {areaData.allCandidates.map((candidate, idx) => (
              <div
                key={candidate.id}
                className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition bg-gray-50"
              >
                <div className="flex items-start gap-2">
                  <span className="inline-block w-6 h-6 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center font-bold">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">{candidate.name}</p>
                    <p className="text-sm text-gray-600 truncate">{candidate.party}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
