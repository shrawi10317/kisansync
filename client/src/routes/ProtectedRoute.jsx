import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HOME_PATH, LOGIN_PATH } from '../utils/roles';

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  if (!user) {
    return <Navigate to={LOGIN_PATH[role]} state={{ from: location }} replace />;
  }
  if (user.role !== role) {
    return <Navigate to={HOME_PATH[user.role]} replace />;
  }
  return children;
}