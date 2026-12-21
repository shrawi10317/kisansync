import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Power, Cpu } from 'lucide-react';
import api from '../../services/api';

const EMPTY = {
  name: '', code: '', address: '', district: '', state: 'Maharashtra', pinCode: '',
  contactPhone: '', lat: '', lng: '', openTime: '09:00', closeTime: '17:00',
  dailyCapacity: '', avgProcessingMinutes: '10', status: 'operational',
  closureReason: '', machines: '0',
};

const STATUS_STYLE = {
  operational: 'bg-green-100 text-green-800',
  limited: 'bg-yellow-100 text-yellow-800',
  closed: 'bg-red-100 text-red-800',
};

function validate(f) {
  const e = {};
  if (f.name.trim().length < 3) e.name = 'Centre name is required';
  if (!/^[A-Za-z0-9-]{3,20}$/.test(f.code.trim())) e.code = '3-20 letters, numbers or hyphens';
  if (f.address.trim().length < 3) e.address = 'Address is required';
  if (f.district.trim().length < 2) e.district = 'District is required';
  if (f.state.trim().length < 2) e.state = 'State is required';
  if (f.pinCode.trim() && !/^[1-9]\d{5}$/.test(f.pinCode.trim())) e.pinCode = 'Enter a valid 6-digit PIN';
  const lat = Number(f.lat), lng = Number(f.lng);
  if (f.lat === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) e.lat = 'Latitude must be between -90 and 90';
  if (f.lng === '' || !Number.isFinite(lng) || lng < -180 || lng > 180) e.lng = 'Longitude must be between -180 and 180';
  if (!(Number(f.dailyCapacity) >= 1)) e.dailyCapacity = 'Enter a capacity of at least 1';
  if (!(Number(f.avgProcessingMinutes) >= 1)) e.avgProcessingMinutes = 'Enter minutes (1 or more)';
  if (f.openTime >= f.closeTime) e.closeTime = 'Closing time must be after opening time';
  return e;
}

const TEXT_FIELDS = [
  ['name', 'Centre name', 'text'], ['code', 'Centre code', 'text'],
  ['address', 'Address', 'text'], ['district', 'District', 'text'],
  ['state', 'State', 'text'], ['pinCode', 'PIN code (optional)', 'text'],
  ['contactPhone', 'Contact phone (optional)', 'text'],
  ['lat', 'Latitude', 'number'], ['lng', 'Longitude', 'number'],
  ['openTime', 'Opening time', 'time'], ['closeTime', 'Closing time', 'time'],
  ['dailyCapacity', 'Daily capacity (farmers)', 'number'],
  ['avgProcessingMinutes', 'Avg processing minutes per farmer', 'number'],
];

export default function AdminCentres() {
  const [centres, setCentres] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState(null); // null = form closed
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [machines, setMachines] = useState([]);
  const [newMachine, setNewMachine] = useState({ machineCode: '', name: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const res = await api.get('/admin/centres', { params: { page, limit: 10, q: search || undefined } });
      setCentres(res.data.centres);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      setListError(err.response?.data?.message || 'Could not load centres');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openAdd = () => {
    setEditingId(null); setForm({ ...EMPTY }); setErrors({}); setFormError(''); setMachines([]);
  };

  const openEdit = async (c) => {
    setEditingId(c.id);
    setForm({
      name: c.name, code: c.code, address: c.address, district: c.district, state: c.state,
      pinCode: c.pinCode || '', contactPhone: c.contactPhone || '', lat: String(c.lat), lng: String(c.lng),
      openTime: c.workingHours.open, closeTime: c.workingHours.close,
      dailyCapacity: String(c.dailyCapacity), avgProcessingMinutes: String(c.avgProcessingMinutes),
      status: c.status, closureReason: c.closureReason || '', machines: '0',
    });
    setErrors({}); setFormError(''); setNewMachine({ machineCode: '', name: '' });
    try {
      const res = await api.get(`/centres/${c.id}`);
      setMachines(res.data.centre.machines || []);
    } catch {
      setMachines([]);
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      name: form.name.trim(), code: form.code.trim(), address: form.address.trim(),
      district: form.district.trim(), state: form.state.trim(),
      lat: Number(form.lat), lng: Number(form.lng),
      openTime: form.openTime, closeTime: form.closeTime,
      dailyCapacity: Number(form.dailyCapacity),
      avgProcessingMinutes: Number(form.avgProcessingMinutes),
      status: form.status,
    };
    if (form.pinCode.trim()) payload.pinCode = form.pinCode.trim();
    if (form.contactPhone.trim()) payload.contactPhone = form.contactPhone.trim();
    if (form.status === 'closed' && form.closureReason.trim()) payload.closureReason = form.closureReason.trim();
    if (!editingId) payload.machines = Number(form.machines) || 0;

    setSaving(true);
    try {
      if (editingId) await api.put(`/admin/centres/${editingId}`, payload);
      else await api.post('/admin/centres', payload);
      setNotice(editingId ? 'Centre updated' : 'Centre created');
      setForm(null);
      setEditingId(null);
      setPage(1);
      await load();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not save the centre');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    setNotice(''); setListError('');
    try {
      if (c.isActive) {
        if (!window.confirm(`Deactivate "${c.name}"? Farmers will no longer see it. Records are kept.`)) return;
        await api.delete(`/admin/centres/${c.id}`);
        setNotice('Centre deactivated');
      } else {
        await api.put(`/admin/centres/${c.id}`, { isActive: true });
        setNotice('Centre reactivated');
      }
      await load();
    } catch (err) {
      setListError(err.response?.data?.message || 'Action failed');
    }
  };

  const addMachine = async () => {
    setFormError('');
    try {
      const res = await api.post(`/admin/centres/${editingId}/machines`, newMachine);
      setMachines([...machines, res.data.machine]);
      setNewMachine({ machineCode: '', name: '' });
      await load();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not add the machine');
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <Link to="/admin" className="text-sm text-forest inline-flex items-center gap-1">
              <ArrowLeft size={14} /> Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-forest">Procurement Centres</h1>
          </div>
          <button onClick={openAdd} className="inline-flex items-center gap-2 rounded bg-forest text-white px-4 py-2 font-medium">
            <Plus size={16} /> Add centre
          </button>
        </div>

        {notice && <div className="rounded bg-green-50 border border-green-200 text-green-800 text-sm p-3">{notice}</div>}
        {listError && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{listError}</div>}

        {form && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-4 space-y-4">
            <h2 className="text-lg font-semibold text-forest">{editingId ? 'Edit centre' : 'Add centre'}</h2>
            {formError && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{formError}</div>}

            <div className="grid gap-3 sm:grid-cols-2">
              {TEXT_FIELDS.map(([name, label, type]) => (
                <label key={name} className="block text-sm font-medium">
                  {label}
                  <input
                    name={name} type={type} value={form[name]} onChange={handleChange}
                    step={name === 'lat' || name === 'lng' ? 'any' : undefined}
                    className="mt-1 w-full rounded border border-gray-300 p-2"
                  />
                  {errors[name] && <span className="text-xs text-red-600">{errors[name]}</span>}
                </label>
              ))}
              <label className="block text-sm font-medium">
                Status
                <select name="status" value={form.status} onChange={handleChange} className="mt-1 w-full rounded border border-gray-300 p-2">
                  <option value="operational">Operational</option>
                  <option value="limited">Limited</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
              {form.status === 'closed' && (
                <label className="block text-sm font-medium">
                  Closure reason
                  <input name="closureReason" value={form.closureReason} onChange={handleChange} className="mt-1 w-full rounded border border-gray-300 p-2" />
                </label>
              )}
              {!editingId && (
                <label className="block text-sm font-medium">
                  Number of weighing machines to create
                  <input name="machines" type="number" min="0" max="20" value={form.machines} onChange={handleChange} className="mt-1 w-full rounded border border-gray-300 p-2" />
                </label>
              )}
            </div>

            <p className="text-xs text-gray-600">
              To find coordinates: open openstreetmap.org, right-click the location and choose "Show address".
              The first number is latitude, the second is longitude.
            </p>

            {editingId && (
              <div className="border-t pt-3 space-y-2">
                <h3 className="font-medium inline-flex items-center gap-2"><Cpu size={16} /> Weighing machines</h3>
                {machines.length === 0 && <p className="text-sm text-gray-600">No machines yet.</p>}
                <ul className="text-sm space-y-1">
                  {machines.map((m) => (
                    <li key={m._id || m.machineCode}>{m.machineCode} · {m.name} · {m.status}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <input placeholder="ID (e.g. M3)" value={newMachine.machineCode} onChange={(e) => setNewMachine({ ...newMachine, machineCode: e.target.value })} className="rounded border border-gray-300 p-2 w-28" />
                  <input placeholder="Machine name" value={newMachine.name} onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })} className="rounded border border-gray-300 p-2 flex-1 min-w-40" />
                  <button type="button" onClick={addMachine} className="rounded bg-leaf text-white px-3 py-2">Add machine</button>
                </div>
                <p className="text-xs text-gray-600">Machine status changes (breakdowns) are made by officers in Phase 4.</p>
              </div>
            )}

            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="rounded bg-forest text-white px-4 py-2 font-medium disabled:opacity-60">
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create centre'}
              </button>
              <button type="button" onClick={() => { setForm(null); setEditingId(null); }} className="rounded border border-gray-300 px-4 py-2">
                Cancel
              </button>
            </div>
          </form>
        )}

        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(q.trim()); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, code or district" className="flex-1 rounded border border-gray-300 p-2 bg-white" />
          <button type="submit" className="rounded bg-leaf text-white px-4 py-2">Search</button>
        </form>

        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-cream text-left">
              <tr>
                <th className="p-3">Centre</th><th className="p-3">District</th><th className="p-3">Status</th>
                <th className="p-3">Machines</th><th className="p-3">Capacity</th><th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td className="p-3" colSpan="6">Loading...</td></tr>}
              {!loading && centres.length === 0 && <tr><td className="p-3" colSpan="6">No centres found.</td></tr>}
              {!loading && centres.map((c) => (
                <tr key={c.id} className={`border-t ${c.isActive ? '' : 'opacity-60'}`}>
                  <td className="p-3">
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-gray-600">
                      {c.code} {c.isDemo && <span className="ml-1 rounded bg-gold/40 px-1">DEMO</span>}
                      {!c.isActive && <span className="ml-1 rounded bg-gray-200 px-1">INACTIVE</span>}
                    </div>
                  </td>
                  <td className="p-3">{c.district}</td>
                  <td className="p-3"><span className={`rounded px-2 py-0.5 text-xs ${STATUS_STYLE[c.status]}`}>{c.status}</span></td>
                  <td className="p-3">{c.operationalMachines}/{c.totalMachines} working</td>
                  <td className="p-3">{c.dailyCapacity}/day</td>
                  <td className="p-3 whitespace-nowrap">
                    <button onClick={() => openEdit(c)} className="inline-flex items-center gap-1 text-forest mr-3"><Pencil size={14} /> Edit</button>
                    <button onClick={() => toggleActive(c)} className="inline-flex items-center gap-1 text-red-700"><Power size={14} /> {c.isActive ? 'Deactivate' : 'Activate'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40">Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}