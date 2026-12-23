import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useOfficerCentre } from '../../hooks/useOfficerCentre';

function Card({ label, value, tone = '' }) {
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <div className="text-xs text-gray-600">{label}</div>
      <div className={`text-2xl font-bold ${tone || 'text-forest'}`}>{value}</div>
    </div>
  );
}

function Bars({ title, rows, labelKey, emptyText }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <h2 className="font-semibold text-forest mb-2">{title}</h2>
      {rows.every((r) => r.count === 0) || rows.length === 0 ? (
        <p className="text-sm text-gray-600">{emptyText}</p>
      ) : (
        <div className="space-y-1.5">
          {rows.map((r) => (
            <div key={r[labelKey]} className="flex items-center gap-2 text-xs">
              <span className="w-20 shrink-0 text-gray-700">{r[labelKey]}</span>
              <div className="flex-1 bg-cream rounded h-4">
                <div className="bg-leaf h-4 rounded" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
              <span className="w-6 text-right">{r.count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OfficerDashboard() {
  const { centreId } = useOfficerCentre();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.get('/officer/dashboard', { params: { centreId } })
      .then((res) => { if (!cancelled) setData(res.data); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Could not load the dashboard'); });
    return () => { cancelled = true; };
  }, [centreId]);

  if (error) return <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>;
  if (!data) return <p>Loading dashboard...</p>;
  const c = data.cards;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-forest">Dashboard <span className="text-sm font-normal text-gray-600">({data.date})</span></h1>
      {c.unavailableReason && <div className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">Centre cannot process farmers: {c.unavailableReason}</div>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card label="Today's bookings" value={c.todaysBookings} />
        <Card label="Farmers arrived" value={c.farmersArrived} />
        <Card label="Waiting" value={c.waiting} />
        <Card label="Processing" value={c.processing} />
        <Card label="Completed" value={c.completed} />
        <Card label="Current queue size" value={c.queueSize} />
        <Card label="Operational machines" value={`${c.operationalMachines} of ${c.totalMachines}`} tone={c.operationalMachines === 0 ? 'text-red-700' : ''} />
        <Card label="Farmers served at once" value={c.servers} tone={c.servers === 0 ? 'text-red-700' : ''} />
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <Bars title="Hourly bookings (today)" rows={data.charts.hourlyBookings} labelKey="slot" emptyText="No bookings today." />
        <Bars title="Completed procurement (last 7 days)" rows={data.charts.dailyProcurement} labelKey="date" emptyText="Nothing completed in the last 7 days." />
        <Bars title="Queue status (today)" rows={data.charts.queueStatus} labelKey="status" emptyText="No queue entries today." />
        <Bars title="Machine availability" rows={data.charts.machines} labelKey="status" emptyText="No machines recorded." />
      </div>
    </div>
  );
}