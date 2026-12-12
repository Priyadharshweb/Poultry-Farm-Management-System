import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Loading, EmptyState } from '../components/States';
import { useAuth } from './AuthContext';

/** Internal pages: anyone who is not signed in is sent to /login. */
export function RequireAuth({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <Loading label="Checking your session…" />;
  if (status !== 'authed') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

/** Administration pages (the backend enforces this too). */
export function RequireAdmin({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <EmptyState icon={ShieldAlert} title="Administrators only" text="You do not have access to this page." />;
  }
  return children;
}

/** Login / sign-up pages: a signed-in user goes straight to the dashboard. */
export function PublicOnly({ children }) {
  const { status } = useAuth();
  if (status === 'checking') return <Loading label="Checking your session…" />;
  if (status === 'authed') return <Navigate to="/dashboard" replace />;
  return children;
}
