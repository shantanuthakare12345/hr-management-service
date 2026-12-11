import { Navigate, Outlet } from "react-router-dom";
export default function ProtectedRoute({ allowedRoles, }) {
    const token = sessionStorage.getItem("access_token");
    const storedUser = sessionStorage.getItem("user");
    if (!token || !storedUser) {
        return <Navigate to="/login" replace/>;
    }
    let role;
    try {
        const user = JSON.parse(storedUser);
        role = user.role;
    }
    catch {
        return <Navigate to="/login" replace/>;
    }
    if (!allowedRoles.includes(role)) {
        return <Navigate to="/login" replace/>;
    }
    return <Outlet />;
}
