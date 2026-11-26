// =====================================================================
// RequireAuth.jsx  (FRONTEND) - NEW
// A guest who types /library into the address bar is sent to
// the Log in page instead because security
// =====================================================================

import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

export default function RequireAuth({ children }) {
  const { user } = useAuth();
  // Logged in: show the page. Guest: redirect to /login.
  // "replace" stops the back button from bouncing the user back here.
  return user ? children : <Navigate to="/login" replace />;
}