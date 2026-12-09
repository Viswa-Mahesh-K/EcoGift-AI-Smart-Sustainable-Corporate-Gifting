import { Navigate, useLocation } from "react-router-dom";
import authService from "../services/authService";

const getHomeForRole = (role) => {
  const upper = String(role || "").toUpperCase();
  if (upper === "ADMIN") return "/admin/dashboard";
  if (upper === "SELLER") return "/seller/dashboard";
  return "/";
};

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const location = useLocation();
  const loggedIn = authService.isLoggedIn();
  const user = authService.getCurrentUser();

  if (!loggedIn || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const normalizedRole =
    String(user.role || "").toUpperCase() === "CUSTOMER"
      ? "BUYER"
      : String(user.role || "").toUpperCase();

  if (allowedRoles.length > 0 && !allowedRoles.includes(normalizedRole)) {
    return <Navigate to={getHomeForRole(normalizedRole)} replace />;
  }

  return children;
}
