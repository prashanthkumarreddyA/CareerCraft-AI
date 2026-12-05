import { Navigate, Outlet, useLocation } from 'react-router';
import { LoadingState } from './PageState';
import { useAuth } from '../context/AuthContext';

/** Pages that need a signed-in user. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'verifying') return <LoadingState label="Checking your session?" />;
  if (status === 'signed_out') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Sign-in/sign-up pages: signed-in users go straight to the app. */
export function GuestOnly() {
  const { status } = useAuth();
  if (status === 'verifying') return <LoadingState label="Checking your session?" />;
  if (status === 'signed_in') return <Navigate to="/" replace />;
  return <Outlet />;
}
