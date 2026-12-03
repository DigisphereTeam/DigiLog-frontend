import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../features/auth/context/AuthContext";

export const ProtectedRoute = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

export const RoleGuard = ({ allowedRoles }) => {
  const { role } = useAuth();

  const userRole = role?.toLowerCase();
  const normalizedAllowedRoles = allowedRoles.map((r) => r.toLowerCase());

  if (!userRole || !normalizedAllowedRoles.includes(userRole)) {
    // Redirect users to their respective home modules
    if (userRole === "employee") {
      return <Navigate to="/calendar" replace />;
    }

    if (userRole === "collegeadmin") {
      return <Navigate to="/college-dashboard" replace />;
    }

    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

// Auto-redirects users to their respective default home module on root path '/'
export const RootRedirect = () => {
  const { role } = useAuth();
  const userRole = role?.toLowerCase();

  if (userRole === "employee") {
    return <Navigate to="/calendar" replace />;
  }

  if (userRole === "collegeadmin") {
    return <Navigate to="/college-dashboard" replace />;
  }

  return <Navigate to="/dashboard" replace />;
};

export default ProtectedRoute;
