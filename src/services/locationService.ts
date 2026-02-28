/**
 * Location & Area API Integration
 * 
 * Provides autocomplete and validation for locations and areas.
 * Uses Google Places API, OpenStreetMap Nominatim, and Kenya administrative data.
 */

import { LOCATION_STANDARDS, API_ENDPOINTS } from '@/constants/dataStandards';

// ============================================
// LOCATION SEARCH (Google Places API)
// ============================================
export interface LocationSuggestion {
  name: string;
  county: string;
  subcounty?: string;
  latitude: number;
  longitude: number;
  placeId?: string;
  source: 'google' | 'nominatim' | 'kenya-db';
}

/**
 * Search for Kenya locations using Google Places API
 * Requires VITE_GOOGLE_MAPS_API_KEY environment variable
 */
export const searchLocations = async (query: string): Promise<LocationSuggestion[]> => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn('Google Maps API key not set');
    return getLocationFromKenyaDb(query);
  }

  try {
    // Bias search to Kenya
    const response = await fetch(
      `${API_ENDPOINTS.GOOGLE_PLACES_API}/autocomplete/json?input=${encodeURIComponent(
        query
      )}&components=country:ke&key=${apiKey}`
    );

    if (!response.ok) throw new Error('Google Places API error');

    const data = await response.json();
    const suggestions: LocationSuggestion[] = [];

    // Get details for each suggestion
    for (const prediction of data.predictions.slice(0, 5)) {
      const details = await getPlaceDetails(prediction.place_id, apiKey);
      if (details) {
        suggestions.push(details);
      }
    }

    return suggestions;
  } catch (error) {
    console.warn('Google Places API failed, falling back to Kenya database:', error);
    return getLocationFromKenyaDb(query);
  }
};

/**
 * Get detailed location info from Google Places
 */
const getPlaceDetails = async (placeId: string, apiKey: string): Promise<LocationSuggestion | null> => {
  try {
    const response = await fetch(
      `${API_ENDPOINTS.GOOGLE_PLACES_API}/details/json?place_id=${placeId}&fields=formatted_address,geometry,address_components&key=${apiKey}`
    );

    if (!response.ok) return null;

    const data = await response.json();
    const result = data.result;

    // Extract county and subcounty from address components
    let county = '';
    let subcounty = '';

    result.address_components?.forEach((component: any) => {
      if (component.types.includes('administrative_area_level_1')) {
        county = component.long_name;
      } else if (component.types.includes('administrative_area_level_2')) {
        subcounty = component.long_name;
      }
    });

    if (!LOCATION_STANDARDS.isValidCounty(county)) {
      return null; // Not in Kenya
    }

    return {
      name: result.formatted_address,
      county,
      subcounty,
      latitude: result.geometry.location.lat,
      longitude: result.geometry.location.lng,
      placeId,
      source: 'google',
    };
  } catch (error) {
    console.warn('Failed to get place details:', error);
    return null;
  }
};

// ============================================
// FALLBACK: Kenya Database Lookup
// ============================================
/**
 * Local Kenya administrative data
 * Can be replaced with external database call
 */
const KENYA_LOCATIONS_DB: { [key: string]: LocationSuggestion[] } = {
  kiambu: [
    {
      name: 'Limuru, Kiambu',
      county: 'Kiambu',
      subcounty: 'Limuru',
      latitude: -0.954,
      longitude: 36.646,
      source: 'kenya-db',
    },
    {
      name: 'Kiambaa, Kiambu',
      county: 'Kiambu',
      subcounty: 'Kiambaa',
      latitude: -0.614,
      longitude: 36.815,
      source: 'kenya-db',
    },
    {
      name: 'Nyeri, Kiambu',
      county: 'Kiambu',
      subcounty: 'Nyeri',
      latitude: -0.527,
      longitude: 36.953,
      source: 'kenya-db',
    },
  ],
  nakuru: [
    {
      name: 'Nakuru City, Nakuru',
      county: 'Nakuru',
      subcounty: 'Nakuru',
      latitude: -0.303,
      longitude: 36.08,
      source: 'kenya-db',
    },
    {
      name: 'Rongai, Nakuru',
      county: 'Nakuru',
      subcounty: 'Rongai',
      latitude: -0.394,
      longitude: 36.163,
      source: 'kenya-db',
    },
  ],
  kajiado: [
    {
      name: 'Kajiado Town, Kajiado',
      county: 'Kajiado',
      subcounty: 'Kajiado',
      latitude: -2.046,
      longitude: 36.778,
      source: 'kenya-db',
    },
  ],
  kisii: [
    {
      name: 'Kisii City, Kisii',
      county: 'Kisii',
      subcounty: 'Kisii',
      latitude: -0.681,
      longitude: 34.768,
      source: 'kenya-db',
    },
  ],
};

const getLocationFromKenyaDb = (query: string): LocationSuggestion[] => {
  const q = query.toLowerCase();
  const suggestions: LocationSuggestion[] = [];

  for (const [county, locations] of Object.entries(KENYA_LOCATIONS_DB)) {
    for (const location of locations) {
      if (location.county.toLowerCase().includes(q) || location.subcounty?.toLowerCase().includes(q)) {
        suggestions.push(location);
      }
    }
  }

  return suggestions;
};

// ============================================
// REVERSE GEOCODING (GPS to Location)
// ============================================
/**
 * Get location name from GPS coordinates
 * Uses OpenStreetMap Nominatim (free, no API key required)
 */
export const getLocationFromCoordinates = async (
  latitude: number,
  longitude: number
): Promise<LocationSuggestion | null> => {
  try {
    const response = await fetch(
      `${API_ENDPOINTS.NOMINATIM_API}/reverse?format=json&lat=${latitude}&lon=${longitude}`
    );

    if (!response.ok) return null;

    const data = await response.json();

    // Extract Kenya location info
    const address = data.address || {};
    const county = address.county || address.state || '';
    const subcounty = address.suburb || address.village || address.town || '';

    if (!LOCATION_STANDARDS.isValidCounty(county)) {
      return null; // Not in Kenya
    }

    return {
      name: data.display_name,
      county,
      subcounty,
      latitude,
      longitude,
      source: 'nominatim',
    };
  } catch (error) {
    console.warn('Reverse geocoding failed:', error);
    return null;
  }
};

// ============================================
// AREA ESTIMATION (from GPS trail)
// ============================================
/**
 * Estimate area covered based on GPS trail
 * Uses Shoelace algorithm to calculate polygon area
 */
export const estimateAreaFromGPSTrail = (gpsPoints: Array<{ latitude: number; longitude: number }>): number => {
  if (gpsPoints.length < 3) {
    return 0;
  }

  // Convert GPS points to polygon and calculate area using Shoelace formula
  let area = 0;
  const n = gpsPoints.length;

  for (let i = 0; i < n; i++) {
    const lat1 = gpsPoints[i].latitude;
    const lng1 = gpsPoints[i].longitude;
    const lat2 = gpsPoints[(i + 1) % n].latitude;
    const lng2 = gpsPoints[(i + 1) % n].longitude;

    area += (lng1 * lat2 - lng2 * lat1);
  }

  area = Math.abs(area) / 2;

  // Convert from degrees² to square meters
  // Rough approximation: 1 degree latitude ≈ 111 km
  const metersPerDegreeLat = 111000;
  const metersPerDegreeLng = Math.cos((gpsPoints[0].latitude * Math.PI) / 180) * 111000;

  const areaSquareMeters = area * metersPerDegreeLat * metersPerDegreeLng;

  // Convert to acres (1 acre = 4046.86 m²)
  const acres = areaSquareMeters / 4046.86;

  return Math.max(0, acres); // Ensure non-negative
};

// ============================================
// LOCATION VALIDATION & STANDARDIZATION
// ============================================
/**
 * Validates location exists in Kenya and returns standardized format
 */
export const standardizeLocation = async (location: string): Promise<string | null> => {
  // Search for location
  const suggestions = await searchLocations(location);

  if (suggestions.length === 0) {
    return null;
  }

  // Return first match in standardized format
  const match = suggestions[0];
  return match.subcounty ? `${match.county}, ${match.subcounty}` : match.county;
};

// ============================================
// COUNTY AUTOCOMPLETE
// ============================================
/**
 * Get list of all Kenya counties for autocomplete
 */
export const getKenyaCounties = (): string[] => {
  return LOCATION_STANDARDS.VALID_COUNTIES;
};

/**
 * Filter counties by search term
 */
export const searchCounties = (query: string): string[] => {
  const q = query.toLowerCase();
  return LOCATION_STANDARDS.VALID_COUNTIES.filter((county) => county.toLowerCase().includes(q));
};

// ============================================
// EXPORT
// ============================================
export default {
  searchLocations,
  getLocationFromCoordinates,
  estimateAreaFromGPSTrail,
  standardizeLocation,
  getKenyaCounties,
  searchCounties,
};
