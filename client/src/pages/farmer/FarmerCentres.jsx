import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LocateFixed } from 'lucide-react';
import api from '../../services/api';
import CentreMap from '../../components/CentreMap';
import CentreCard from '../../components/CentreCard';

export default function FarmerCentres() {
  const [origin, setOrigin] = useState(null);
  const [locStatus, setLocStatus] = useState('asking'); // asking | granted | denied | unsupported
  const [districts, setDistricts] = useState([]);
  const [district, setDistrict] = useState('');
  const [operationalOnly, setOperationalOnly] = useState(false);
  const [radius, setRadius] = useState('100');
  const [centres, setCentres] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocStatus('unsupported');
      return;
    }
    setLocStatus('asking');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLoading(true);
        setError('');
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocStatus('granted');
      },
      () => setLocStatus('denied'),
      { timeout: 10000 }
    );
  };

  useEffect(() => {
    const timeoutId = setTimeout(requestLocation, 0);
    return () => clearTimeout(timeoutId);
  }, []);

  // District list comes from stored centres
  useEffect(() => {
    api.get('/centres').then((res) => {
      setDistricts([...new Set(res.data.centres.map((c) => c.district))].sort());
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = {};
    if (district) params.district = district;
    if (operationalOnly) params.operational = 'true';
    let url = '/centres';
    if (origin) {
      params.lat = origin.lat;
      params.lng = origin.lng;
      if (radius !== 'all') {
        url = '/centres/nearby';
        params.radiusKm = radius;
      }
    }

    api.get(url, { params })
      .then((res) => { if (!cancelled) setCentres(res.data.centres); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Could not load centres'); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [origin, district, operationalOnly, radius]);

  const updateDistrict = (value) => {
    setLoading(true);
    setError('');
    setDistrict(value);
  };

  const updateRadius = (value) => {
    setLoading(true);
    setError('');
    setRadius(value);
  };

  const updateOperationalOnly = (value) => {
    setLoading(true);
    setError('');
    setOperationalOnly(value);
  };

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <div>
          <Link to="/farmer" className="text-sm text-forest inline-flex items-center gap-1"><ArrowLeft size={14} /> Dashboard</Link>
          <h1 className="text-2xl font-bold text-forest">Find a Procurement Centre</h1>
        </div>

        {locStatus === 'asking' && <div className="rounded bg-blue-50 border border-blue-200 text-blue-800 text-sm p-3">Requesting your location. Allow access in the browser prompt, or choose a district below.</div>}
        {locStatus === 'granted' && <div className="rounded bg-green-50 border border-green-200 text-green-800 text-sm p-3">Using your current location. Distances are straight-line, not road distance.</div>}
        {(locStatus === 'denied' || locStatus === 'unsupported') && (
          <div className="rounded bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-3 flex flex-wrap items-center gap-2">
            {locStatus === 'denied' ? 'Location access was denied.' : 'This browser does not support location.'} Pick a district below to filter centres. Distances are not shown without your location.
            {locStatus === 'denied' && (
              <button onClick={requestLocation} className="inline-flex items-center gap-1 underline"><LocateFixed size={14} /> Try again</button>
            )}
          </div>
        )}

        <div className="bg-white rounded-xl shadow p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <label className="text-sm font-medium">District
            <select value={district} onChange={(e) => updateDistrict(e.target.value)} className="mt-1 w-full rounded border border-gray-300 p-2">
              <option value="">All districts</option>
              {districts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Nearby radius
            <select value={radius} onChange={(e) => updateRadius(e.target.value)} disabled={!origin} className="mt-1 w-full rounded border border-gray-300 p-2 disabled:bg-gray-100">
              <option value="25">Within 25 km</option>
              <option value="50">Within 50 km</option>
              <option value="100">Within 100 km</option>
              <option value="200">Within 200 km</option>
              <option value="all">Any distance</option>
            </select>
          </label>
          <label className="text-sm flex items-center gap-2">
            <input type="checkbox" checked={operationalOnly} onChange={(e) => updateOperationalOnly(e.target.checked)} />
            Operational centres only
          </label>
          <div className="text-xs text-gray-500 space-y-1">
            <label className="flex items-center gap-2"><input type="checkbox" disabled /> Available slots (after booking is built)</label>
            <label className="flex items-center gap-2"><input type="checkbox" disabled /> Queue conditions (after queue engine)</label>
          </div>
        </div>

        {error && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>}

        <CentreMap centres={centres} origin={origin} selectedId={selectedId} onSelect={setSelectedId} />

        {loading && <p className="text-sm">Loading centres...</p>}
        {!loading && !error && centres.length === 0 && (
          <p className="text-sm bg-white rounded-xl shadow p-4">No centres match these filters. Try a larger radius or another district.</p>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {centres.map((c) => (
            <CentreCard key={c.id} centre={c} selected={c.id === selectedId} onSelect={setSelectedId} />
          ))}
        </div>
      </div>
    </div>
  );
}