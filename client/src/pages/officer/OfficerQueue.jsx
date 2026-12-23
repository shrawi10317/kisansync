import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { istDate } from '../../utils/dates';
import { useOfficerCentre } from '../../hooks/useOfficerCentre';

function waitText(e) {
  if (e.status === 'processing' || e.status === 'paused') return '-';
  if (e.estimatedWaitMinutes == null) return e.estimateReason || 'Not calculated';
  return `${e.estimatedWaitMinutes} min${e.estimateStatus === 'late' ? ' (past closing time)' : ''}`;
}

const ACTIONS = {
  booked: [['arrive', 'Mark arrived'], ['missed', 'Missed']],
  arrived: [['start', 'Start'], ['missed', 'Missed']],
  waiting: [['start', 'Start'], ['missed', 'Missed']],
  processing: [['pause', 'Pause'], ['complete', 'Complete']],
  paused: [['start', 'Resume']],
};

export default function OfficerQueue() {
  const { centreId } = useOfficerCentre();
  const today = istDate(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  const refresh = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    api.get('/officer/queue', { params: { centreId, date: today } })
      .then((res) => { if (!cancelled) { setData(res.data); setError(''); } })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Could not load the queue'); });
    return () => { cancelled = true; };
  }, [centreId, today, reload]);

  useEffect(() => {
    const t = setInterval(refresh, 15000); // live updates arrive with Socket.IO in Phase 5
    return () => clearInterval(t);
  }, [refresh]);

  const run = async (request, success) => {
    setBusy(true); setNotice(''); setError('');
    try {
      await request();
      setNotice(success);
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const act = (entry, action) => {
    if (action === 'arrive') return run(() => api.put(`/officer/bookings/${entry.bookingRef}/arrival`), 'Arrival recorded');
    if (action === 'missed' && !window.confirm(`Mark ${entry.tokenNumber} as missed?`)) return null;
    return run(() => api.put(`/officer/queue/${entry.id}/status`, { action }), 'Queue updated');
  };

  const callNext = () => run(() => api.put('/officer/queue/call-next', { centreId }), 'Next farmer called');

  if (!data && error) return <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>;
  if (!data) return <p>Loading queue...</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-forest">Live queue <span className="text-sm font-normal text-gray-600">({data.date})</span></h1>
        <div className="flex gap-2">
          <button onClick={refresh} className="inline-flex items-center gap-1 rounded border border-gray-300 px-3 py-1.5 text-sm"><RefreshCw size={14} /> Refresh</button>
          <button onClick={callNext} disabled={busy} className="rounded bg-forest text-white px-4 py-1.5 text-sm disabled:opacity-60">Call next farmer</button>
        </div>
      </div>

      <div className="text-sm bg-white rounded-xl shadow p-3">
        Machines working: <strong>{data.capacity.operationalMachines}</strong> · Staff available: <strong>{data.capacity.availableStaff ?? 'not recorded'}</strong> · Farmers served at once: <strong>{data.capacity.servers}</strong>
        {data.capacity.unavailableReason && <div className="text-red-700 mt-1">Cannot process farmers: {data.capacity.unavailableReason}. Waiting-time estimates are switched off.</div>}
      </div>

      {notice && <div className="rounded bg-green-50 border border-green-200 text-green-800 text-sm p-3">{notice}</div>}
      {error && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-cream text-left">
            <tr><th className="p-3">#</th><th className="p-3">Token</th><th className="p-3">Slot</th><th className="p-3">Farmer</th><th className="p-3">Crop</th><th className="p-3">Status</th><th className="p-3">Est. wait</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody>
            {data.entries.length === 0 && <tr><td className="p-3" colSpan="8">The queue is empty today.</td></tr>}
            {data.entries.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="p-3">{e.position}</td>
                <td className="p-3 font-medium">{e.tokenNumber}</td>
                <td className="p-3">{e.slotStart}</td>
                <td className="p-3">{e.farmerName}</td>
                <td className="p-3">{e.crop} · {e.quantity} {e.unit}</td>
                <td className="p-3"><span className="rounded bg-leaf/20 px-2 text-xs uppercase">{e.status}</span></td>
                <td className="p-3 text-xs">{waitText(e)}</td>
                <td className="p-3 whitespace-nowrap space-x-1">
                  {(ACTIONS[e.status] || []).map(([action, label]) => (
                    <button key={action} disabled={busy} onClick={() => act(e, action)} className="rounded border border-forest text-forest px-2 py-1 text-xs disabled:opacity-50">{label}</button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-600">Queue order follows booking order. "Start" works only for the farmer who is next, so the queue cannot be skipped. The page refreshes every 15 seconds.</p>
    </div>
  );
}