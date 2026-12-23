import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { istDate } from '../../utils/dates';
import { useOfficerCentre } from '../../hooks/useOfficerCentre';

const STATUSES = ['booked', 'arrived', 'waiting', 'processing', 'completed', 'cancelled', 'missed'];

export default function OfficerBookings() {
  const { centreId } = useOfficerCentre();
  const [date, setDate] = useState(istDate(0));
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ bookings: [], totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);

  const load = useCallback(() => {
    let cancelled = false;
    api.get('/officer/bookings', { params: { centreId, date, status: status || undefined, q: search || undefined, page, limit: 15 } })
      .then((res) => { if (!cancelled) { setData(res.data); setError(''); } })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Could not load bookings'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [centreId, date, status, search, page]);

  useEffect(() => load(), [load, reload]);

  const arrive = async (bookingId) => {
    setNotice(''); setError('');
    try {
      await api.put(`/officer/bookings/${bookingId}/arrival`);
      setNotice('Arrival recorded');
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not record arrival');
    }
  };

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold text-forest">Bookings</h1>
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(q.trim()); }} className="bg-white rounded-xl shadow p-3 flex flex-wrap gap-2 items-end text-sm">
        <label>Date<input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className="block rounded border border-gray-300 p-1.5" /></label>
        <label>Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="block rounded border border-gray-300 p-1.5">
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="flex-1 min-w-48">Search (token, booking ID, farmer)
          <input value={q} onChange={(e) => setQ(e.target.value)} className="block w-full rounded border border-gray-300 p-1.5" />
        </label>
        <button type="submit" className="rounded bg-leaf text-white px-4 py-1.5">Search</button>
      </form>

      {notice && <div className="rounded bg-green-50 border border-green-200 text-green-800 text-sm p-3">{notice}</div>}
      {error && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-cream text-left">
            <tr><th className="p-3">Token</th><th className="p-3">Booking ID</th><th className="p-3">Farmer</th><th className="p-3">Crop</th><th className="p-3">Quantity</th><th className="p-3">Slot</th><th className="p-3">Status</th><th className="p-3">Action</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td className="p-3" colSpan="8">Loading...</td></tr>}
            {!loading && data.bookings.length === 0 && <tr><td className="p-3" colSpan="8">No bookings match.</td></tr>}
            {data.bookings.map((b) => (
              <tr key={b.id} className="border-t">
                <td className="p-3 font-medium">{b.tokenNumber}</td>
                <td className="p-3">{b.bookingId}</td>
                <td className="p-3">{b.farmerName}<div className="text-xs text-gray-600">{b.farmerMobile}</div></td>
                <td className="p-3">{b.crop}{b.variety ? ` (${b.variety})` : ''}</td>
                <td className="p-3">{b.quantity} {b.unit}</td>
                <td className="p-3">{b.slotStart} - {b.slotEnd}</td>
                <td className="p-3"><span className="rounded bg-leaf/20 px-2 text-xs uppercase">{b.status}</span></td>
                <td className="p-3">{b.status === 'booked' && <button onClick={() => arrive(b.id)} className="rounded bg-forest text-white px-3 py-1 text-xs">Confirm arrival</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40">Previous</button>
        <span>Page {page} of {data.totalPages} ({data.total} bookings)</span>
        <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}