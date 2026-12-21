import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PlaceholderDashboard({ title, pendingPhase, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow p-6 space-y-3">
        <h1 className="text-2xl font-bold text-forest">{title}</h1>
        <p>
          Signed in as <strong>{user.name}</strong> ({user.role})
        </p>
        <p className="text-sm text-gray-600">
          Dashboard content is <strong>pending</strong> and will be built in {pendingPhase}. Authentication and
          role protection are working.
        </p>
        {children}
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded bg-gold text-ink px-4 py-2 font-medium"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>
    </div>
  );
}