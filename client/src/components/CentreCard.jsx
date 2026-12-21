import { Link } from 'react-router-dom';
import { MapPin, Cpu, Clock } from 'lucide-react';
import { formatTime } from '../utils/format';

const NOT_YET = 'Not available yet';

export function AvailabilityBadge({ availability }) {
  if (availability.acceptingFarmers) {
    const limited = availability.centreStatus === 'limited';
    return (
      <span className={`rounded px-2 py-0.5 text-xs ${limited ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
        {limited ? 'Limited capacity' : 'Operational'}
      </span>
    );
  }
  return <span className="rounded px-2 py-0.5 text-xs bg-red-100 text-red-800">Not accepting farmers</span>;
}

export default function CentreCard({ centre, selected, onSelect }) {
  const a = centre.availability;
  return (
    <div
      onClick={() => onSelect?.(centre.id)}
      className={`bg-white rounded-xl shadow p-4 space-y-2 cursor-pointer border-2 ${selected ? 'border-leaf' : 'border-transparent'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-forest">{centre.name}</h3>
        <AvailabilityBadge availability={a} />
      </div>
      {centre.isDemo && (
        <span className="inline-block rounded bg-gold/40 px-2 text-xs">DEMO DATA - not a real centre</span>
      )}
      <p className="text-sm text-gray-700 flex gap-1"><MapPin size={14} className="mt-0.5 shrink-0" />{centre.address}</p>
      <dl className="text-sm grid grid-cols-2 gap-x-3 gap-y-1">
        <dt className="text-gray-600">Distance</dt>
        <dd>{centre.distanceKm != null ? `${centre.distanceKm} km (straight line)` : 'Location not shared'}</dd>
        <dt className="text-gray-600 flex items-center gap-1"><Cpu size={13} />Machines</dt>
        <dd>{a.operationalMachines} of {a.totalMachines} working</dd>
        <dt className="text-gray-600">Queue length</dt>
        <dd className="text-gray-500">{a.queueLength ?? NOT_YET}</dd>
        <dt className="text-gray-600">Available slots</dt>
        <dd className="text-gray-500">{a.availableSlots ?? NOT_YET}</dd>
        <dt className="text-gray-600">Estimated wait</dt>
        <dd className="text-gray-500">{a.estimatedWaitMinutes ?? NOT_YET}</dd>
      </dl>
      {a.unavailableReason && <p className="text-xs text-red-700">{a.unavailableReason}</p>}
      <p className="text-xs text-gray-500 flex items-center gap-1"><Clock size={12} />Last updated {formatTime(a.lastUpdated)}</p>
      <Link to={`/farmer/centres/${centre.id}`} className="inline-block text-sm text-forest underline" onClick={(e) => e.stopPropagation()}>
        View details
      </Link>
    </div>
  );
}