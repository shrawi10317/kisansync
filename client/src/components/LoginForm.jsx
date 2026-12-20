import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { HOME_PATH } from '../utils/roles';

export default function LoginForm({ role, title, subtitle, identifierLabel, links = [] }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your login ID and password');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(role, identifier.trim(), password);
      navigate(HOME_PATH[user.role], { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-xl shadow p-6 space-y-4">
        <div className="text-center">
          <Sprout className="mx-auto text-leaf" size={40} />
          <h1 className="text-2xl font-bold text-forest mt-2">{title}</h1>
          <p className="text-sm text-gray-600">{subtitle}</p>
        </div>

        {error && (
          <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">
            {error}
          </div>
        )}

        <label className="block text-sm font-medium">
          {identifierLabel}
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
            className="mt-1 w-full rounded border border-gray-300 p-2"
          />
        </label>

        <label className="block text-sm font-medium">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="mt-1 w-full rounded border border-gray-300 p-2"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-forest text-white py-2 font-medium hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? 'Signing in...' : 'Login'}
        </button>

        <div className="text-sm text-center space-y-1">
          {links.map((l) => (
            <div key={l.to}>
              <Link to={l.to} className="text-forest underline">
                {l.label}
              </Link>
            </div>
          ))}
        </div>
      </form>
    </div>
  );
}