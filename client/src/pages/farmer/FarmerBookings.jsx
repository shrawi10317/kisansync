import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import { formatDate } from '../../utils/dates';

const FILTERS = [['', 'All'], ['active', 'Active'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];

export default function FarmerBookings() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ bookings: [], totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.get('/bookings', { params: { status: status || undefined, page, limit: 10 } })
      .then((res) => {
        if (cancelled) return;
        setData(res.data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Could not load bookings');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [status, page]);

  const changeStatus = (value) => {
    setLoading(true);
    setError('');
    setStatus(value);
    setPage(1);
  };

  const changePage = (value) => {
    setLoading(true);
    setError('');
    setPage(value);
  };

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <div>
          <Link to="/farmer" className="text-sm text-forest inline-flex items-center gap-1"><ArrowLeft size={14} /> Dashboard</Link>
          <h1 className="text-2xl font-bold text-forest">My bookings</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(([v, label]) => (
            <button key={v} onClick={() => changeStatus(v)} className={`rounded-full px-3 py-1 text-sm border ${status === v ? 'bg-forest text-white border-forest' : 'bg-white border-gray-300'}`}>{label}</button>
          ))}
        </div>
        {error && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>}
        {loading && <p className="text-sm">Loading...</p>}
        {!loading && !error && data.bookings.length === 0 && <p className="bg-white rounded-xl shadow p-4 text-sm">No bookings yet. <Link to="/farmer/centres" className="text-forest underline">Find a centre</Link> to book a slot.</p>}
        <div className="space-y-3">
          {data.bookings.map((b) => (
            <Link key={b._id} to={`/farmer/bookings/${b._id}`} className="block bg-white rounded-xl shadow p-4 text-sm hover:ring-2 ring-leaf">
              <div className="flex justify-between gap-2"><span className="font-semibold text-forest">{b.tokenNumber || b.bookingId}</span><span className="rounded bg-leaf/20 px-2 text-xs uppercase self-start">{b.status}</span></div>
              <div>{b.crop} · {b.expectedQuantity} {b.unit}</div>
              <div className="text-gray-600">{b.centre?.name}</div>
              <div className="text-gray-600">{formatDate(b.scheduledDate)}, {b.slotStart} - {b.slotEnd}</div>
            </Link>
          ))}
        </div>
        <div className="flex items-center justify-between text-sm">
          <button disabled={page <= 1} onClick={() => changePage(page - 1)} className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40">Previous</button>
          <span>Page {page} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages} onClick={() => changePage(page + 1)} className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}