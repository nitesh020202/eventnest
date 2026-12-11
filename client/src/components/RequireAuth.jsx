import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { PageLoader } from './ui.jsx';

// Hides org pages from logged-out users. The real protection is on the
// server (requireOrg); this only decides what to render.
export default function RequireAuth({ children }) {
  const { org, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <PageLoader />;
  if (!org) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
