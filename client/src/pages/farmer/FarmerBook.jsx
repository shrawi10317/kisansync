import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import { istDate, formatDate } from '../../utils/dates';

export default function FarmerBook() {
  const { centreId } = useParams();
  const navigate = useNavigate();
  const [centre, setCentre] = useState(null);
  const [crops, setCrops] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({ crop: '', variety: '', expectedQuantity: '', season: 'rabi', date: istDate(0) });
  const [slots, setSlots] = useState([]);
  const [slotsError, setSlotsError] = useState('');
  const [startTime, setStartTime] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slotsReload, setSlotsReload] = useState(0);

  useEffect(() => {
    Promise.all([api.get(`/centres/${centreId}`), api.get('/crops')])
      .then(([c, k]) => { setCentre(c.data.centre); setCrops(k.data.crops); })
      .catch((err) => setLoadError(err.response?.data?.message || 'Could not load booking details'));
  }, [centreId]);

  useEffect(() => {
    let cancelled = false;
    api.get(`/centres/${centreId}/slots`, { params: { date: form.date } })
      .then((res) => {
        if (cancelled) return;
        setSlots(res.data.slots);
        setSlotsError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setSlots([]);
        setSlotsError(err.response?.data?.message || 'Could not load slots');
      });
    return () => { cancelled = true; };
  }, [centreId, form.date, slotsReload]);

  const selectedCrop = crops.find((c) => c.name === form.crop);
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'date') setStartTime('');
    setForm({ ...form, [name]: value, ...(name === 'crop' ? { variety: '' } : {}) });
  };

  const validate = () => {
    const e = {};
    if (!selectedCrop) e.crop = 'Select a crop';
    const q = Number(form.expectedQuantity);
    if (!(q > 0)) e.expectedQuantity = 'Enter a quantity greater than 0';
    else if (selectedCrop && (q < selectedCrop.minQuantity || q > selectedCrop.maxQuantity))
      e.expectedQuantity = `Quantity must be between ${selectedCrop.minQuantity} and ${selectedCrop.maxQuantity} ${selectedCrop.unit}`;
    if (selectedCrop && selectedCrop.season !== 'all' && selectedCrop.season !== form.season)
      e.season = `${selectedCrop.name} is procured in the ${selectedCrop.season} season`;
    if (!startTime) e.slot = 'Choose a time slot';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setSubmitError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        centreId, date: form.date, startTime,
        crop: form.crop, variety: form.variety || undefined,
        expectedQuantity: Number(form.expectedQuantity), season: form.season,
      });
      navigate(`/farmer/bookings/${res.data.booking.id}`, { state: { justBooked: true } });
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Could not create booking');
      setStartTime('');
      setSlotsReload((n) => n + 1); // refresh remaining capacity after a rejection
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return <div className="p-6 space-y-2"><div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{loadError}</div><Link to="/farmer/centres" className="text-forest underline">Back to centres</Link></div>;
  }
  if (!centre) return <div className="p-6">Loading...</div>;

  const dates = Array.from({ length: 8 }, (_, i) => istDate(i));

  return (
    <div className="min-h-screen p-4 md:p-6">
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-4">
        <Link to={`/farmer/centres/${centreId}`} className="text-sm text-forest inline-flex items-center gap-1"><ArrowLeft size={14} /> Centre details</Link>
        <h1 className="text-2xl font-bold text-forest">Book a slot</h1>
        <div className="bg-white rounded-xl shadow p-4 text-sm">
          <div className="font-medium">{centre.name}</div>
          {centre.isDemo && <span className="inline-block rounded bg-gold/40 px-2 text-xs mt-1">DEMO DATA - not a real centre</span>}
          <div className="text-gray-600">{centre.address}</div>
        </div>

        {submitError && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{submitError}</div>}

        <div className="bg-white rounded-xl shadow p-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Crop
            <select name="crop" value={form.crop} onChange={handleChange} className="mt-1 w-full rounded border border-gray-300 p-2">
              <option value="">Select crop</option>
              {crops.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
            {errors.crop && <span className="text-xs text-red-600">{errors.crop}</span>}
          </label>
          <label className="text-sm font-medium">Variety (optional)
            <select name="variety" value={form.variety} onChange={handleChange} disabled={!selectedCrop?.varieties.length} className="mt-1 w-full rounded border border-gray-300 p-2 disabled:bg-gray-100">
              <option value="">Any / not sure</option>
              {selectedCrop?.varieties.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Expected quantity ({selectedCrop?.unit || 'quintal'})
            <input name="expectedQuantity" type="number" step="any" min="0" value={form.expectedQuantity} onChange={handleChange} className="mt-1 w-full rounded border border-gray-300 p-2" />
            {errors.expectedQuantity && <span className="text-xs text-red-600">{errors.expectedQuantity}</span>}
          </label>
          <label className="text-sm font-medium">Procurement season
            <select name="season" value={form.season} onChange={handleChange} className="mt-1 w-full rounded border border-gray-300 p-2">
              <option value="kharif">Kharif</option>
              <option value="rabi">Rabi</option>
              <option value="zaid">Zaid</option>
            </select>
            {errors.season && <span className="text-xs text-red-600">{errors.season}</span>}
          </label>
          <label className="text-sm font-medium sm:col-span-2">Preferred date
            <select name="date" value={form.date} onChange={handleChange} className="mt-1 w-full rounded border border-gray-300 p-2">
              {dates.map((d) => <option key={d} value={d}>{formatDate(d)}</option>)}
            </select>
          </label>
        </div>

        <div className="bg-white rounded-xl shadow p-4 space-y-2">
          <h2 className="font-semibold text-forest">Available time slots</h2>
          {slotsError && <p className="text-sm text-red-700">{slotsError}</p>}
          {!slotsError && slots.length === 0 && <p className="text-sm text-gray-600">No slots for this date.</p>}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {slots.map((s) => (
              <button
                key={s.startTime} type="button" disabled={!s.bookable}
                onClick={() => setStartTime(s.startTime)}
                className={`rounded border p-2 text-sm text-left ${startTime === s.startTime ? 'border-forest bg-forest text-white' : 'border-gray-300 bg-white'} disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <div className="font-medium">{s.startTime} - {s.endTime}</div>
                <div className="text-xs">{s.bookable ? `${s.remaining} of ${s.capacity} left` : s.reason}</div>
              </button>
            ))}
          </div>
          {errors.slot && <span className="text-xs text-red-600">{errors.slot}</span>}
        </div>

        <button type="submit" disabled={submitting} className="w-full rounded bg-forest text-white py-2 font-medium disabled:opacity-60">
          {submitting ? 'Booking...' : 'Confirm booking'}
        </button>
      </form>
    </div>
  );
}