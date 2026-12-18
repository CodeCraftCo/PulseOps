import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/ui/Feedback';

// Blocks the page unless the user is logged in (and has one of `roles`, when given).
// This only controls what the UI shows - the backend enforces permissions again on every request.
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader label="Checking your session…" />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

// For /login and /register: logged-in users go straight to the dashboard.
export function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader label="Checking your session…" />;
  if (user) return <Navigate to="/" replace />;
  return children;
}
