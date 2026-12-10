
import { Navigate, Outlet } from "react-router-dom";

type UserRole = "ADMIN" | "HR" | "EMPLOYEE";

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
}

export default function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const token = sessionStorage.getItem("access_token");
  const storedUser = sessionStorage.getItem("user");

  if (!token || !storedUser) {
    return <Navigate to="/login" replace />;
  }

  let role: string;

  try {
    const user = JSON.parse(storedUser);
    role = user.role;
  } catch {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(role as UserRole)) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
