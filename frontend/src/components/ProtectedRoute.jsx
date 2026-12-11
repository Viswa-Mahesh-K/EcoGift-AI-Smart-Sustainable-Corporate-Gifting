import { Navigate, useLocation } from "react-router-dom";
import authService from "../services/authService";

const getHomeForRole = (role) => {
  const upper = String(role || "").toUpperCase();
  if (upper === "ADMIN") return "/admin/dashboard";
  if (upper === "SELLER") return "/seller/dashboard";
  return "/";
};

const normalizeRole = (role) => {
  const upper = String(role || "").toUpperCase();
  return upper === "CUSTOMER" ? "BUYER" : upper;
};

/**
 * Requires authentication and optionally enforces exact allowed roles.
 */
export default function ProtectedRoute({ allowedRoles = [], children }) {
  const location = useLocation();
  const loggedIn = authService.isLoggedIn();
  const user = authService.getCurrentUser();

  if (!loggedIn || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const normalizedRole = normalizeRole(user.role);
  if (allowedRoles.length > 0 && !allowedRoles.includes(normalizedRole)) {
    return <Navigate to={getHomeForRole(normalizedRole)} replace />;
  }

  return children;
}

/**
 * Isolates buyer shopping / personalization pages so authenticated ADMIN or SELLER
 * users are routed strictly to their own operational dashboards.
 */
export function BuyerOnlyRoute({ requireAuth = false, children }) {
  const location = useLocation();
  const loggedIn = authService.isLoggedIn();
  const user = authService.getCurrentUser();

  if (requireAuth && (!loggedIn || !user)) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (loggedIn && user) {
    const role = normalizeRole(user.role);
    if (role === "ADMIN" || role === "SELLER") {
      return <Navigate to={getHomeForRole(role)} replace />;
    }
  }

  return children;
}
