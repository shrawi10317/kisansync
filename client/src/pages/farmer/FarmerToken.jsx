import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import api from '../../services/api';
import { formatDate } from '../../utils/dates';

const NOT_YET = 'Not available yet';

export default function FarmerToken() {
  const { id } = useParams();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.justBooked ? 'Booking confirmed. Your token is ready.' : '');
  const [cancelling, setCancelling] = useState(false);

  const load = () =>
    api.get(`/bookings/${id}`).then((res) => setData(res.data)).catch((err) => setError(err.response?.data?.message || 'Could not load the booking'));

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  const cancel = async () => {
    if (!window.confirm('Cancel this booking? Your slot will be released.')) return;
    setCancelling(true); setError(''); setNotice('');
    try {
      await api.post(`/bookings/${id}/cancel`, {});
      setNotice('Booking cancelled.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel the booking');
    } finally {
      setCancelling(false);
    }
  };

  if (!data && error) return <div className="p-6 space-y-2"><div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div><Link to="/farmer/bookings" className="text-forest underline">My bookings</Link></div>;
  if (!data) return <div className="p-6">Loading...</div>;

  const { booking: b, token, queue, farmerName } = data;
  const canCancel = ['booked', 'confirmed'].includes(b.status);

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-md mx-auto space-y-4">
        <Link to="/farmer/bookings" className="text-sm text-forest inline-flex items-center gap-1 print:hidden"><ArrowLeft size={14} /> My bookings</Link>
        {notice && <div className="rounded bg-green-50 border border-green-200 text-green-800 text-sm p-3 print:hidden">{notice}</div>}
        {error && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3 print:hidden">{error}</div>}

        <div className="bg-white rounded-xl shadow p-5 space-y-3 border-t-4 border-forest">
          <div className="text-center">
            <div className="text-xs text-gray-600">KisanSync digital token</div>
            <div className="text-3xl font-bold text-forest tracking-wide">{token?.tokenNumber || '-'}</div>
            <span className="inline-block rounded bg-leaf/20 px-2 py-0.5 text-xs uppercase mt-1">{b.status}</span>
          </div>
          {b.centre?.isDemo && <div className="text-center text-xs rounded bg-gold/40 py-0.5">DEMO DATA - not a real centre</div>}
          <dl className="text-sm grid grid-cols-2 gap-y-1.5 gap-x-3">
            <dt className="text-gray-600">Farmer</dt><dd>{farmerName}</dd>
            <dt className="text-gray-600">Booking ID</dt><dd className="break-all">{b.bookingId}</dd>
            <dt className="text-gray-600">Crop</dt><dd>{b.crop}{b.variety ? ` (${b.variety})` : ''}</dd>
            <dt className="text-gray-600">Expected quantity</dt><dd>{b.expectedQuantity} {b.unit}</dd>
            <dt className="text-gray-600">Centre</dt><dd>{b.centre?.name}</dd>
            <dt className="text-gray-600">Date</dt><dd>{formatDate(b.scheduledDate)}</dd>
            <dt className="text-gray-600">Time</dt><dd>{b.slotStart} - {b.slotEnd}</dd>
            <dt className="text-gray-600">Farmers ahead</dt><dd>{queue?.farmersAhead ?? '-'}</dd>
            <dt className="text-gray-600">Estimated wait</dt>
            <dd className="text-gray-500">{queue?.estimatedWaitMinutes != null ? `${queue.estimatedWaitMinutes} min` : NOT_YET}</dd>
          </dl>
        </div>

        <div className="flex gap-2 print:hidden">
          <button onClick={() => window.print()} className="flex-1 inline-flex items-center justify-center gap-2 rounded bg-forest text-white py-2"><Printer size={16} /> Print / save as PDF</button>
          {canCancel && <button onClick={cancel} disabled={cancelling} className="rounded border border-red-300 text-red-700 px-4 py-2 disabled:opacity-60">{cancelling ? 'Cancelling...' : 'Cancel booking'}</button>}
        </div>
      </div>
    </div>
  );
}