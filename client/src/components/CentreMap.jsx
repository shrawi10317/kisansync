import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { defaultIcon } from '../utils/leafletIcon';

function MapController({ centres, origin, selectedId }) {
  const map = useMap();

  useEffect(() => {
    const pts = centres.map((c) => [c.location.lat, c.location.lng]);
    if (origin) pts.push([origin.lat, origin.lng]);
    if (pts.length === 1) map.setView(pts[0], 11);
    else if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40] });
  }, [centres, origin, map]);

  useEffect(() => {
    if (!selectedId) return;
    const c = centres.find((x) => x.id === selectedId);
    if (c) map.flyTo([c.location.lat, c.location.lng], Math.max(map.getZoom(), 10));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return null;
}

export default function CentreMap({ centres, origin, selectedId, onSelect }) {
  return (
    <MapContainer center={[19.7515, 75.7139]} zoom={6} className="h-[420px] w-full rounded-xl z-0">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapController centres={centres} origin={origin} selectedId={selectedId} />

      {origin && (
        <CircleMarker center={[origin.lat, origin.lng]} radius={8} pathOptions={{ color: '#174B35', fillColor: '#E7B84B', fillOpacity: 0.9 }}>
          <Popup>Your location</Popup>
        </CircleMarker>
      )}

      {centres.map((c) => (
        <Marker
          key={c.id}
          position={[c.location.lat, c.location.lng]}
          icon={defaultIcon}
          eventHandlers={{ click: () => onSelect?.(c.id) }}
        >
          <Popup>
            <strong>{c.name}</strong>
            {c.isDemo && <div className="text-xs">DEMO DATA</div>}
            <div className="text-xs">
              {c.availability.acceptingFarmers ? 'Accepting farmers' : 'Not accepting farmers'}
              {c.distanceKm != null && ` · ${c.distanceKm} km`}
            </div>
            <Link to={`/farmer/centres/${c.id}`}>View details</Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}