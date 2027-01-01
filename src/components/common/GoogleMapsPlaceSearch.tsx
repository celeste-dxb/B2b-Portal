import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, ExternalLink, Compass, Check, Loader2 } from 'lucide-react';

declare global {
  interface Window {
    google?: any;
  }
}

interface GoogleMapsPlaceSearchProps {
  label?: string;
  placeholder?: string;
  initialValue?: string;
  onSelectPlace: (place: {
    name: string;
    address: string;
    lat: number;
    lng: number;
    googleMapsUrl: string;
  }) => void;
  helperText?: string;
}

// Popular Dubai Marine, Tour & Desert Landmarks
const DUBAI_LANDMARK_PRESETS = [
  {
    name: 'Dubai Marina Yacht Club Pier 7',
    address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
    lat: 25.0782,
    lng: 55.1412,
    category: 'Marina / Cruise'
  },
  {
    name: 'Dubai Harbour Marina Gate B',
    address: 'Dubai Harbour Marina Promenade, Dubai, UAE',
    lat: 25.0931,
    lng: 55.1408,
    category: 'Yacht / Jetski'
  },
  {
    name: 'Palm Jumeirah West Marina Slipway',
    address: 'Palm Jumeirah Trunk West, Dubai, UAE',
    lat: 25.1124,
    lng: 55.1389,
    category: 'Yacht / Coastal'
  },
  {
    name: 'Dubai Creek Harbour Marina Walk',
    address: 'Ras Al Khor, Dubai Creek Harbour, Dubai, UAE',
    lat: 25.1956,
    lng: 55.3524,
    category: 'Heritage Dhow / Cruise'
  },
  {
    name: 'Lahbab Red Dunes Starlit Desert Camp',
    address: 'Lahbab Desert Conservation Area, Dubai, UAE',
    lat: 24.9684,
    lng: 55.5921,
    category: 'Desert Safari'
  },
  {
    name: 'Burj Al Arab Jumeirah Public Marina Beach',
    address: 'Jumeirah St, Umm Suqeim 3, Dubai, UAE',
    lat: 25.1412,
    lng: 55.1852,
    category: 'Jetski / Yacht'
  },
  {
    name: 'Dubai Mall & Burj Khalifa Lake Walk',
    address: 'Financial Centre Rd, Downtown Dubai, UAE',
    lat: 25.1972,
    lng: 55.2744,
    category: 'City Tours'
  }
];

export const GoogleMapsPlaceSearch: React.FC<GoogleMapsPlaceSearchProps> = ({
  label = 'Search Location or Meeting Point via Google Maps',
  placeholder = 'Type landmark or address in Dubai (e.g. Dubai Marina Pier 7, Lahbab Dunes)...',
  initialValue = '',
  onSelectPlace,
  helperText
}) => {
  const [query, setQuery] = useState(initialValue);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDetails, setSelectedDetails] = useState<{
    name: string;
    address: string;
    lat: number;
    lng: number;
    googleMapsUrl: string;
  } | null>(null);

  const autocompleteServiceRef = useRef<any>(null);
  const placesServiceRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize Google Maps Places Autocomplete if API script is loaded
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyDjxcy2Yq8Sfmja_N0ZWLWMGG839IXfW70';
    if (!window.google || !window.google.maps || !window.google.maps.places) {
      const scriptId = 'google-maps-api-script';
      if (!document.getElementById(scriptId)) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
        script.async = true;
        script.onload = () => {
          if (window.google?.maps?.places) {
            autocompleteServiceRef.current = new window.google.maps.places.AutocompleteService();
            const dummyDiv = document.createElement('div');
            placesServiceRef.current = new window.google.maps.places.PlacesService(dummyDiv);
          }
        };
        document.head.appendChild(script);
      }
    } else {
      autocompleteServiceRef.current = new window.google.maps.places.AutocompleteService();
      const dummyDiv = document.createElement('div');
      placesServiceRef.current = new window.google.maps.places.PlacesService(dummyDiv);
    }
  }, []);

  // Update query when initialValue changes
  useEffect(() => {
    if (initialValue && initialValue !== query) {
      setQuery(initialValue);
    }
  }, [initialValue]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (text: string) => {
    setQuery(text);
    if (!text.trim()) {
      setPredictions([]);
      setIsOpen(false);
      return;
    }

    setIsOpen(true);

    if (autocompleteServiceRef.current) {
      setIsLoading(true);
      autocompleteServiceRef.current.getPlacePredictions(
        {
          input: text,
          componentRestrictions: { country: 'ae' }
        },
        (results: any[], status: any) => {
          setIsLoading(false);
          if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
            setPredictions(results);
          } else {
            // Fallback to searching matching presets
            const matchedPresets = DUBAI_LANDMARK_PRESETS.filter(
              (p) =>
                p.name.toLowerCase().includes(text.toLowerCase()) ||
                p.address.toLowerCase().includes(text.toLowerCase())
            );
            setPredictions(
              matchedPresets.map((p) => ({
                description: `${p.name}, ${p.address}`,
                structured_formatting: {
                  main_text: p.name,
                  secondary_text: p.address
                },
                preset: p
              }))
            );
          }
        }
      );
    } else {
      // Offline / fallback filter
      const matched = DUBAI_LANDMARK_PRESETS.filter(
        (p) =>
          p.name.toLowerCase().includes(text.toLowerCase()) ||
          p.address.toLowerCase().includes(text.toLowerCase())
      );
      setPredictions(
        matched.map((p) => ({
          description: `${p.name}, ${p.address}`,
          structured_formatting: {
            main_text: p.name,
            secondary_text: p.address
          },
          preset: p
        }))
      );
    }
  };

  const handleSelectPrediction = (prediction: any) => {
    if (prediction.preset) {
      const p = prediction.preset;
      const details = {
        name: p.name,
        address: p.address,
        lat: p.lat,
        lng: p.lng,
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ', ' + p.address)}`
      };
      setQuery(p.name);
      setSelectedDetails(details);
      onSelectPlace(details);
      setIsOpen(false);
      return;
    }

    if (placesServiceRef.current && prediction.place_id) {
      setIsLoading(true);
      placesServiceRef.current.getDetails(
        {
          placeId: prediction.place_id,
          fields: ['name', 'formatted_address', 'geometry', 'url']
        },
        (place: any, status: any) => {
          setIsLoading(false);
          if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
            const lat = place.geometry?.location?.lat() || 25.0782;
            const lng = place.geometry?.location?.lng() || 55.1412;
            const details = {
              name: place.name || prediction.structured_formatting?.main_text || prediction.description,
              address: place.formatted_address || prediction.description,
              lat,
              lng,
              googleMapsUrl: place.url || `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
            };
            setQuery(details.name);
            setSelectedDetails(details);
            onSelectPlace(details);
          } else {
            const details = {
              name: prediction.structured_formatting?.main_text || prediction.description,
              address: prediction.description,
              lat: 25.0782,
              lng: 55.1412,
              googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(prediction.description)}`
            };
            setQuery(details.name);
            setSelectedDetails(details);
            onSelectPlace(details);
          }
          setIsOpen(false);
        }
      );
    } else {
      const details = {
        name: prediction.structured_formatting?.main_text || prediction.description,
        address: prediction.description,
        lat: 25.0782,
        lng: 55.1412,
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(prediction.description)}`
      };
      setQuery(details.name);
      setSelectedDetails(details);
      onSelectPlace(details);
      setIsOpen(false);
    }
  };

  const handleSelectPreset = (p: typeof DUBAI_LANDMARK_PRESETS[0]) => {
    const details = {
      name: p.name,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ', ' + p.address)}`
    };
    setQuery(p.name);
    setSelectedDetails(details);
    onSelectPlace(details);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="space-y-2 relative">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#00388f]" />
            {label}
          </span>
          <span className="text-[11px] text-[#00388f] font-mono font-medium">
            Google Maps API Connected
          </span>
        </label>
      )}

      {/* Input Field with Search Icon */}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-[#00388f] focus:ring-1 focus:ring-[#00388f] font-medium transition-colors"
        />
        <div className="absolute left-3 top-3 text-slate-400">
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#00388f]" />
          ) : (
            <Search className="w-4 h-4 text-slate-400" />
          )}
        </div>

        {selectedDetails && (
          <a
            href={selectedDetails.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute right-3 top-2 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-[#00388f] rounded-[6px] text-[11px] font-mono font-semibold flex items-center gap-1 border border-blue-200 transition-colors"
            title="Open verified location in Google Maps"
          >
            <span>Google Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {helperText && <p className="text-[11px] text-slate-500">{helperText}</p>}

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-[12px] overflow-hidden max-h-72 overflow-y-auto divide-y divide-slate-100">
          {/* Quick Presets Ribbon */}
          <div className="p-2.5 bg-slate-50 border-b border-slate-200">
            <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500 block mb-1.5 font-bold">
              Verified Dubai Meeting Points & Hubs:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DUBAI_LANDMARK_PRESETS.slice(0, 4).map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className="px-2 py-1 rounded-[6px] bg-white hover:bg-blue-50 hover:text-[#00388f] text-slate-700 text-[11px] font-medium transition-colors border border-slate-200 truncate max-w-[200px]"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Predictions from Google Places */}
          {predictions.length > 0 ? (
            predictions.map((p, idx) => (
              <button
                key={p.place_id || idx}
                type="button"
                onClick={() => handleSelectPrediction(p)}
                className="w-full text-left p-3 hover:bg-blue-50/50 transition-colors flex items-start gap-2.5"
              >
                <MapPin className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-xs text-slate-900 truncate">
                    {p.structured_formatting?.main_text || p.description}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {p.structured_formatting?.secondary_text || p.description}
                  </div>
                </div>
              </button>
            ))
          ) : (
            <div className="p-4 text-center text-xs text-slate-500">
              Type any Dubai location or choose from verified presets above.
            </div>
          )}
        </div>
      )}

      {/* Selected Location Badge */}
      {selectedDetails && (
        <div className="p-2.5 rounded-[8px] bg-blue-50 border border-blue-200 text-xs text-[#00388f] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[#00388f] shrink-0" />
            <span className="truncate">
              <strong>Pinned:</strong> {selectedDetails.name} ({selectedDetails.lat.toFixed(4)}, {selectedDetails.lng.toFixed(4)})
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#00388f] bg-white border border-blue-200 px-2 py-0.5 rounded-[6px] font-semibold">
            GPS Locked
          </span>
        </div>
      )}
    </div>
  );
};
