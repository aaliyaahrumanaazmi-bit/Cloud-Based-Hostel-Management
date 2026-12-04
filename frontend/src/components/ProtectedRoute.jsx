import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Layout from './Layout';

export function getDefaultRouteForRole(role) {
  switch (role) {
    case 'STUDENT':
      return '/student';
    case 'MESS_STAFF':
      return '/mess';
    case 'ADMIN':
    case 'WARDEN':
    default:
      return '/warden';
  }
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500 animate-pulse">Loading session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <Layout>{children}</Layout>;
}
