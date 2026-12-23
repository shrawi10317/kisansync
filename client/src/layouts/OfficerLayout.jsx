import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OfficerCentreProvider from '../context/OfficerCentreContext';
import { useOfficerCentre } from '../hooks/useOfficerCentre';

const LINKS = [
  ['/officer', 'Dashboard', true],
  ['/officer/bookings', 'Bookings'],
  ['/officer/queue', 'Live queue'],
  ['/officer/capacity', 'Capacity'],
];

function Shell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { centres, centreId, setCentreId, centre, loading, error } = useOfficerCentre();

  return (
    <div className="min-h-screen">
      <header className="bg-forest text-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold">KisanSync Officer</div>
          <div className="flex items-center gap-3 text-sm">
            <span>{user.name}</span>
            <button
              onClick={async () => { await logout(); navigate('/', { replace: true }); }}
              className="inline-flex items-center gap-1 rounded bg-gold text-ink px-3 py-1 font-medium"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
        <nav className="max-w-6xl mx-auto px-4 flex flex-wrap gap-1 text-sm">
          {LINKS.map(([to, label, end]) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) => `px-3 py-2 rounded-t ${isActive ? 'bg-cream text-forest font-medium' : 'hover:bg-white/10'}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto p-4 space-y-4">
        {loading && <p>Loading...</p>}
        {error && <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">{error}</div>}
        {!loading && !error && centres.length === 0 && (
          <div className="rounded bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-3">
            You are not assigned to any centre yet. Ask an administrator to assign you.
          </div>
        )}
        {centre && (
          <>
            <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl shadow p-3 text-sm">
              <label className="font-medium">Centre
                <select value={centreId} onChange={(e) => setCentreId(e.target.value)} className="ml-2 rounded border border-gray-300 p-1">
                  {centres.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <span className="rounded bg-leaf/20 px-2 py-0.5 text-xs uppercase">{centre.status}</span>
              {centre.isDemo && <span className="rounded bg-gold/40 px-2 text-xs">DEMO DATA</span>}
              <span className="text-gray-600">Hours {centre.workingHours.open} - {centre.workingHours.close}</span>
            </div>
            <Outlet key={centreId} />
          </>
        )}
      </main>
    </div>
  );
}

export default function OfficerLayout() {
  return (
    <OfficerCentreProvider>
      <Shell />
    </OfficerCentreProvider>
  );
}