import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../../services/api';
import { defaultIcon } from '../../utils/leafletIcon';
import { AvailabilityBadge } from '../../components/CentreCard';
import { formatTime } from '../../utils/format';

const NOT_YET = 'Not available yet';

export default function FarmerCentreDetails() {
  const { id } = useParams();
  const [centre, setCentre] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/centres/${id}`)
      .then((res) => setCentre(res.data.centre))
      .catch((err) => setError(err.response?.data?.message || 'Could not load the centre'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="p-6">Loading...</div>;
  if (error) {
    return (
      <div className="p-6 space-y-2">
        <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>
        <Link to="/farmer/centres" className="text-forest underline">Back to centres</Link>
      </div>
    );
  }

  const a = centre.availability;
  const pos = [centre.location.lat, centre.location.lng];

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <Link
          to="/farmer/centres"
          className="text-sm text-forest inline-flex items-center gap-1"
        >
          <ArrowLeft size={14} /> All centres
        </Link>

        <div className="bg-white rounded-xl shadow p-5 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-2xl font-bold text-forest">{centre.name}</h1>
            <AvailabilityBadge availability={a} />
          </div>
          {centre.isDemo && (
            <span className="inline-block rounded bg-gold/40 px-2 text-xs">
              DEMO DATA - not a real centre
            </span>
          )}
          <p className="text-sm">
            {centre.address}, {centre.district}, {centre.state}{" "}
            {centre.pinCode || ""}
          </p>
          {a.unavailableReason && (
            <p className="text-sm text-red-700">{a.unavailableReason}</p>
          )}
        </div>

        <MapContainer
          center={pos}
          zoom={12}
          scrollWheelZoom={false}
          className="h-64 w-full rounded-xl z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={pos} icon={defaultIcon} />
        </MapContainer>

        <div className="bg-white rounded-xl shadow p-5 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div>
            <span className="text-gray-600">Working hours: </span>
            {centre.workingHours.open} - {centre.workingHours.close}
          </div>
          <div>
            <span className="text-gray-600">Daily capacity: </span>
            {centre.dailyCapacity} farmers
          </div>
          <div>
            <span className="text-gray-600">Machines working: </span>
            {a.operationalMachines} of {a.totalMachines}
          </div>
          <div>
            <span className="text-gray-600">Within working hours now: </span>
            {a.withinWorkingHours ? "Yes" : "No"}
          </div>
          <div>
            <span className="text-gray-600">Queue length: </span>
            <span className="text-gray-500">{a.queueLength ?? NOT_YET}</span>
          </div>
          <div>
            <span className="text-gray-600">Available slots: </span>
            <span className="text-gray-500">{a.availableSlots ?? NOT_YET}</span>
          </div>
          <div>
            <span className="text-gray-600">Estimated wait: </span>
            <span className="text-gray-500">
              {a.estimatedWaitMinutes ?? NOT_YET}
            </span>
          </div>
          <div>
            <span className="text-gray-600">Contact: </span>
            {centre.contactPhone || "Not available"}
          </div>
          <div className="sm:col-span-2 text-xs text-gray-500">
            Last updated {formatTime(a.lastUpdated)}
          </div>
        </div>

        {centre.machines.length > 0 && (
          <div className="bg-white rounded-xl shadow p-5">
            <h2 className="font-semibold text-forest mb-2">
              Weighing machines
            </h2>
            <ul className="text-sm space-y-1">
              {centre.machines.map((m) => (
                <li key={m.machineCode}>
                  {m.machineCode} · {m.name} · {m.status}
                </li>
              ))}
            </ul>
          </div>
        )}

        {a.acceptingFarmers ? (
          <Link
            to={`/farmer/book/${centre.id}`}
            className="block w-full text-center rounded bg-forest text-white py-2 font-medium"
          >
            Book Slot
          </Link>
        ) : (
          <button
            disabled
            className="w-full rounded bg-gray-300 text-gray-600 py-2 font-medium cursor-not-allowed"
          >
            Booking unavailable: {a.unavailableReason}
          </button>
        )}
      </div>
    </div>
  );
}