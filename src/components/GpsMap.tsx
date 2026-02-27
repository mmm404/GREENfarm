import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface GpsPoint {
  lat: number;
  lng: number;
  label?: string;
}

interface GpsGroup {
  points: GpsPoint[];
  color: string;
  label: string;
}

interface GpsMapProps {
  groups: GpsGroup[];
  height?: number;
}

const FitBounds = ({ groups }: { groups: GpsGroup[] }) => {
  const map = useMap();
  useEffect(() => {
    const allPoints = groups.flatMap((g) => g.points);
    if (allPoints.length > 0) {
      const bounds = L.latLngBounds(allPoints.map((p) => [p.lat, p.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
    }
  }, [groups, map]);
  return null;
};

const createColoredIcon = (color: string) =>
  L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });

const GpsMap = ({ groups, height = 280 }: GpsMapProps) => {
  if (groups.every((g) => g.points.length === 0)) {
    return (
      <div className="flex items-center justify-center rounded-lg bg-muted/30 border border-border" style={{ height }}>
        <p className="text-sm text-muted-foreground">No GPS data available.</p>
      </div>
    );
  }

  const center = groups.flatMap((g) => g.points)[0];

  return (
    <div className="rounded-lg overflow-hidden border border-border" style={{ height }}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds groups={groups} />
        {groups.map((group, gi) => (
          <div key={gi}>
            {group.points.length > 1 && (
              <Polyline
                positions={group.points.map((p) => [p.lat, p.lng] as [number, number])}
                color={group.color}
                weight={3}
                opacity={0.7}
              />
            )}
            {group.points.map((point, pi) => (
              <Marker key={`${gi}-${pi}`} position={[point.lat, point.lng]} icon={createColoredIcon(group.color)}>
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold">{group.label}</p>
                    <p>{point.lat.toFixed(4)}, {point.lng.toFixed(4)}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </div>
        ))}
      </MapContainer>
    </div>
  );
};

export default GpsMap;
