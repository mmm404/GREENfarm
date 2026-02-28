import React, { useEffect, useState } from 'react';

// stub google namespace types to silence TypeScript errors without pulling in
// full @types/google.maps. These definitions match the subset of API we use.

declare global {
  interface Window {
    google?: any;
  }
}

declare namespace google {
  namespace maps {
    type Map = any;
    type Polyline = any;
    type Marker = any;
    type LatLngLiteral = { lat: number; lng: number };
    interface MapOptions { [key: string]: any; }
  }
}

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle } from 'lucide-react';

interface GPSPoint {
  latitude: number;
  longitude: number;
  power: number; // Power consumption at this point (kW)
  timestamp: Date;
  accuracy?: number;
}

interface GPSTrailMapProps {
  points: GPSPoint[];
  title?: string;
  height?: number;
  isLoading?: boolean;
  bookingId?: number;
}

/**
 * GoogleMapsGPSTrail Component
 * Displays GPS trail on Google Maps with color gradient based on power consumption
 * - Green: Easy till (low power consumption)
 * - Yellow: Medium till (medium power consumption)
 * - Red: Hard till (high power consumption)
 */
export const GoogleMapsGPSTrail: React.FC<GPSTrailMapProps> = ({
  points = [],
  title = 'Till Movement Trail',
  height = 400,
  isLoading = false,
  bookingId,
}) => {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [polylines, setPolylines] = useState<google.maps.Polyline[]>([]);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingMap, setLoadingMap] = useState(true);
  const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  // Helper: Interpolate colors
  const interpolateColor = (color1: string, color2: string, ratio: number): string => {
    const c1 = parseInt(color1.slice(1), 16);
    const c2 = parseInt(color2.slice(1), 16);

    const r1 = (c1 >> 16) & 255;
    const g1 = (c1 >> 8) & 255;
    const b1 = c1 & 255;

    const r2 = (c2 >> 16) & 255;
    const g2 = (c2 >> 8) & 255;
    const b2 = c2 & 255;

    const r = Math.round(r1 + (r2 - r1) * ratio);
    const g = Math.round(g1 + (g2 - g1) * ratio);
    const b = Math.round(b1 + (b2 - b1) * ratio);

    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  };

  // Get color based on power consumption (normalized 0-1000 kW scale)
  const getPowerColor = (power: number, maxPower: number = 500): string => {
    const ratio = Math.min(power / maxPower, 1); // Prevents overflow beyond red

    if (ratio <= 0.33) {
      // Green zone (0-33% = easy till)
      return '#22c55e'; // Green
    } else if (ratio <= 0.66) {
      // Yellow zone (33-66% = medium till)
      const yellowRatio = (ratio - 0.33) / 0.33;
      // Interpolate between green and yellow
      return interpolateColor('#22c55e', '#eab308', yellowRatio);
    } else {
      // Red zone (66-100% = hard till)
      const redRatio = (ratio - 0.66) / 0.34;
      // Interpolate between yellow and red
      return interpolateColor('#eab308', '#ef4444', redRatio);
    }
  };

  // Initialize map
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      console.error('Google Maps API key not configured');
      return;
    }

    const mapElement = document.getElementById(`gps-trail-map-${bookingId}`);
    if (!mapElement) return;

    if (!window.google) {
      // Load Google Maps API
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        initializeMap();
      };
      script.onerror = () => {
        console.error('Google Maps script failed to load');
        setLoadError('Unable to load Google Maps API');
        setLoadingMap(false);
      };
      document.head.appendChild(script);
    } else {
      initializeMap();
    }

    return () => {
      // Cleanup polylines and markers
      polylines.forEach((line) => line.setMap(null));
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [GOOGLE_MAPS_API_KEY, bookingId]);

  const initializeMap = () => {
    const mapElement = document.getElementById(`gps-trail-map-${bookingId}`);
    if (!mapElement) {
      setLoadError('Map container not found');
      setLoadingMap(false);
      return;
    }

    if (!window.google || !window.google.maps) {
      setLoadError('Google Maps API unavailable');
      setLoadingMap(false);
      return;
    }

    // Center map at first point or Kenya default
    const center = points.length > 0 ? { lat: points[0].latitude, lng: points[0].longitude } : { lat: -1.286389, lng: 36.817223 };

    const googleMap = new window.google.maps.Map(mapElement, {
      zoom: 16,
      center,
      mapTypeId: 'satellite',
      styles: [
        {
          featureType: 'all',
          elementType: 'labels.text.fill',
          stylers: [{ color: '#ffffff' }],
        },
      ],
    });

    setMap(googleMap);
    drawTrail(googleMap);
    setLoadingMap(false);
  };

  const drawTrail = (googleMap: google.maps.Map) => {
    if (!points || points.length < 2) return;

    const newPolylines: google.maps.Polyline[] = [];
    const newMarkers: google.maps.Marker[] = [];
    const maxPower = Math.max(...points.map((p) => p.power), 500);

    // Draw segments between points (each segment has its own color based on local power)
    for (let i = 0; i < points.length - 1; i++) {
      const point1 = points[i];
      const point2 = points[i + 1];

      // Use average power of both points for this segment's color
      const avgPower = (point1.power + point2.power) / 2;
      const color = getPowerColor(avgPower, maxPower);

      const polyline = new window.google.maps.Polyline({
        path: [
          { lat: point1.latitude, lng: point1.longitude },
          { lat: point2.latitude, lng: point2.longitude },
        ],
        geodesic: true,
        strokeColor: color,
        strokeOpacity: 0.8,
        strokeWeight: 3,
        map: googleMap,
      });

      newPolylines.push(polyline);
    }

    // Add start marker (green)
    const startMarker = new window.google.maps.Marker({
      position: { lat: points[0].latitude, lng: points[0].longitude },
      map: googleMap,
      title: 'Start',
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: '#22c55e',
        fillOpacity: 1,
        strokeColor: '#fff',
        strokeWeight: 2,
      },
    });
    newMarkers.push(startMarker);

    // Add end marker (red)
    const endMarker = new window.google.maps.Marker({
      position: { lat: points[points.length - 1].latitude, lng: points[points.length - 1].longitude },
      map: googleMap,
      title: 'End',
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: '#ef4444',
        fillOpacity: 1,
        strokeColor: '#fff',
        strokeWeight: 2,
      },
    });
    newMarkers.push(endMarker);

    // Add info windows to show power consumption
    points.forEach((point, index) => {
      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div class="bg-white p-2 rounded max-w-xs">
            <p class="font-semibold">Point ${index + 1}</p>
            <p class="text-sm text-gray-600">Power: ${point.power.toFixed(2)} kW</p>
            <p class="text-sm text-gray-600">Time: ${new Date(point.timestamp).toLocaleTimeString()}</p>
            ${point.accuracy ? `<p class="text-sm text-gray-600">Accuracy: ±${point.accuracy.toFixed(0)} m</p>` : ''}
          </div>
        `,
      });

      const marker = new window.google.maps.Marker({
        position: { lat: point.latitude, lng: point.longitude },
        map: googleMap,
        title: `Point ${index + 1}`,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 5,
          fillColor: getPowerColor(point.power, maxPower),
          fillOpacity: 0.7,
          strokeColor: '#fff',
          strokeWeight: 1,
        },
      });

      marker.addListener('click', () => {
        infoWindow.open(googleMap, marker);
      });

      newMarkers.push(marker);
    });

    setPolylines(newPolylines);
    setMarkers(newMarkers);

    // Fit bounds to show entire trail
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach((point) => {
      bounds.extend({ lat: point.latitude, lng: point.longitude });
    });
    googleMap.fitBounds(bounds);
  };

  const getStats = () => {
    if (points.length === 0) return null;

    const powers = points.map((p) => p.power);
    const minPower = Math.min(...powers);
    const maxPower = Math.max(...powers);
    const avgPower = powers.reduce((a, b) => a + b, 0) / powers.length;

    // Calculate distance using Haversine formula
    let totalDistance = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const lat1 = (points[i].latitude * Math.PI) / 180;
      const lat2 = (points[i + 1].latitude * Math.PI) / 180;
      const dLat = ((points[i + 1].latitude - points[i].latitude) * Math.PI) / 180;
      const dLng = ((points[i + 1].longitude - points[i].longitude) * Math.PI) / 180;

      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const R = 6371; // Earth's radius in km
      totalDistance += R * c;
    }

    return { minPower, maxPower, avgPower, totalDistance };
  };

  const stats = getStats();

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Till movement trail with power consumption visualization</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!GOOGLE_MAPS_API_KEY && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <span>Google Maps API key is not configured.</span>
          </Alert>
        )}
        {loadError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <span>{loadError}</span>
          </Alert>
        )}
        {(isLoading || loadingMap) && !loadError && (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin h-6 w-6 text-primary" />
          </div>
        )}
        <div id={`gps-trail-map-${bookingId}`} style={{ width: '100%', height }} />
        {stats && (
          <div className="space-y-1 text-xs text-muted-foreground">
            <p>Distance: {stats.totalDistance.toFixed(2)} km</p>
            <p>Power range: {stats.minPower.toFixed(2)} - {stats.maxPower.toFixed(2)} kW</p>
            <p>Average power: {stats.avgPower.toFixed(2)} kW</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
