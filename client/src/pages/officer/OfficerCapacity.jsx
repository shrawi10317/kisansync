import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useOfficerCentre } from '../../hooks/useOfficerCentre';

function Banner({ tone, children }) {
  const cls = tone === 'ok' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-700';
  return <div role={tone === 'ok' ? undefined : 'alert'} className={`rounded border text-sm p-3 ${cls}`}>{children}</div>;
}

const recalcText = (r) =>
  r ? (r.unavailableReason ? ` Queue estimates switched off: ${r.unavailableReason}.` : ` Queue recalculated for ${r.updated} farmer(s), ${r.servers} served at once.`) : '';

export default function OfficerCapacity() {
  const { centreId, centre } = useOfficerCentre();
  const [machines, setMachines] = useState([]);
  const [reasons, setReasons] = useState({});
  const [staff, setStaff] = useState({ totalStaff: '', availableStaff: '', shift: '', note: '' });
  const [cap, setCap] = useState({
    dailyCapacity: String(centre.dailyCapacity), avgProcessingMinutes: String(centre.avgProcessingMinutes),
    openTime: centre.workingHours.open, closeTime: centre.workingHours.close,
    status: centre.status, closureReason: centre.closureReason || '',
  });
  const [msg, setMsg] = useState(null); // { tone, text }
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/officer/machines', { params: { centreId } }),
      api.get('/officer/staff-availability', { params: { centreId } }),
    ]).then(([m, s]) => {
      if (cancelled) return;
      setMachines(m.data.machines);
      if (s.data.staff) {
        const x = s.data.staff;
        setStaff({ totalStaff: String(x.totalStaff), availableStaff: String(x.availableStaff), shift: x.shift || '', note: x.note || '' });
      }
    }).catch((err) => { if (!cancelled) setMsg({ tone: 'err', text: err.response?.data?.message || 'Could not load capacity data' }); });
    return () => { cancelled = true; };
  }, [centreId, reload]);

  const submit = async (request, success) => {
    setMsg(null);
    try {
      const res = await request();
      setMsg({ tone: 'ok', text: success + recalcText(res.data.recalculation) });
      setReload((n) => n + 1);
    } catch (err) {
      setMsg({ tone: 'err', text: err.response?.data?.message || 'Update failed' });
    }
  };

  const setMachine = (m, status) => {
    const reason = (reasons[m._id] || '').trim();
    if (status !== 'operational' && !reason) {
      setMsg({ tone: 'err', text: `Enter a reason for ${m.machineCode} before marking it ${status}` });
      return;
    }
    submit(() => api.put(`/officer/machines/${m._id}`, { status, breakdownReason: reason || undefined }), `${m.machineCode} is now ${status}.`);
  };

  const saveStaff = (e) => {
    e.preventDefault();
    submit(() => api.put('/officer/staff-availability', {
      centreId, totalStaff: Number(staff.totalStaff), availableStaff: Number(staff.availableStaff),
      shift: staff.shift || undefined, note: staff.note || undefined,
    }), 'Staff availability saved.');
  };

  const saveCapacity = (e) => {
    e.preventDefault();
    const body = {
      dailyCapacity: Number(cap.dailyCapacity), avgProcessingMinutes: Number(cap.avgProcessingMinutes),
      openTime: cap.openTime, closeTime: cap.closeTime, status: cap.status,
    };
    if (cap.status === 'closed') body.closureReason = cap.closureReason;
    submit(() => api.put(`/officer/centres/${centreId}/capacity`, body), 'Centre settings saved.');
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-forest">Centre capacity</h1>
      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}

      <section className="bg-white rounded-xl shadow p-4 space-y-2">
        <h2 className="font-semibold text-forest">Weighing machines</h2>
        {machines.length === 0 && <p className="text-sm text-gray-600">No machines at this centre.</p>}
        {machines.map((m) => (
          <div key={m._id} className="border-t pt-2 flex flex-wrap items-center gap-2 text-sm">
            <div className="w-44"><strong>{m.machineCode}</strong> {m.name}</div>
            <span className={`rounded px-2 text-xs uppercase ${m.status === 'operational' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{m.status}</span>
            {m.breakdownReason && <span className="text-xs text-gray-600">Reason: {m.breakdownReason}</span>}
            <span className="text-xs text-gray-500">Updated {new Date(m.statusUpdatedAt).toLocaleString('en-IN')}</span>
            <input placeholder="Reason (required if not operational)" value={reasons[m._id] || ''} onChange={(e) => setReasons({ ...reasons, [m._id]: e.target.value })} className="flex-1 min-w-48 rounded border border-gray-300 p-1.5" />
            {m.status !== 'operational' && <button onClick={() => setMachine(m, 'operational')} className="rounded bg-forest text-white px-3 py-1">Mark working</button>}
            {m.status !== 'unavailable' && <button onClick={() => setMachine(m, 'unavailable')} className="rounded border border-red-300 text-red-700 px-3 py-1">Breakdown</button>}
            {m.status !== 'maintenance' && <button onClick={() => setMachine(m, 'maintenance')} className="rounded border border-gray-300 px-3 py-1">Maintenance</button>}
          </div>
        ))}
      </section>

      <form onSubmit={saveStaff} className="bg-white rounded-xl shadow p-4 grid gap-3 sm:grid-cols-2 text-sm">
        <h2 className="font-semibold text-forest sm:col-span-2">Staff availability</h2>
        <label>Total staff<input type="number" min="0" value={staff.totalStaff} onChange={(e) => setStaff({ ...staff, totalStaff: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <label>Available now<input type="number" min="0" value={staff.availableStaff} onChange={(e) => setStaff({ ...staff, availableStaff: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <label>Shift<input value={staff.shift} onChange={(e) => setStaff({ ...staff, shift: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <label>Note (who is unavailable)<input value={staff.note} onChange={(e) => setStaff({ ...staff, note: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <div className="sm:col-span-2"><button type="submit" className="rounded bg-forest text-white px-4 py-2">Save staff availability</button></div>
      </form>

      <form onSubmit={saveCapacity} className="bg-white rounded-xl shadow p-4 grid gap-3 sm:grid-cols-2 text-sm">
        <h2 className="font-semibold text-forest sm:col-span-2">Centre settings</h2>
        <label>Daily capacity (farmers)<input type="number" min="1" value={cap.dailyCapacity} onChange={(e) => setCap({ ...cap, dailyCapacity: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <label>Average processing minutes<input type="number" min="1" value={cap.avgProcessingMinutes} onChange={(e) => setCap({ ...cap, avgProcessingMinutes: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <label>Opening time<input type="time" value={cap.openTime} onChange={(e) => setCap({ ...cap, openTime: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <label>Closing time<input type="time" value={cap.closeTime} onChange={(e) => setCap({ ...cap, closeTime: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>
        <label>Status
          <select value={cap.status} onChange={(e) => setCap({ ...cap, status: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2">
            <option value="operational">Operational</option><option value="limited">Limited</option><option value="closed">Temporarily closed</option>
          </select>
        </label>
        {cap.status === 'closed' && <label>Closure reason and expected reopening<input value={cap.closureReason} onChange={(e) => setCap({ ...cap, closureReason: e.target.value })} className="mt-1 block w-full rounded border border-gray-300 p-2" /></label>}
        <div className="sm:col-span-2"><button type="submit" className="rounded bg-forest text-white px-4 py-2">Save centre settings</button></div>
        <p className="sm:col-span-2 text-xs text-gray-600">Daily capacity applies to days whose slots are created from now on. Every change is recorded in the audit log.</p>
      </form>
    </div>
  );
}