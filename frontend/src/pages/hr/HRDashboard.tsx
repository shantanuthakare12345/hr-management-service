
import { useNavigate } from "react-router-dom";

export default function HRDashboard() {
  const navigate = useNavigate();

  const handleLogout = () => {
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  return (
    <div style={{ padding: "30px" }}>
      <h1>HR Dashboard</h1>

      <p>Welcome to the HR Management System.</p>
      <p>You are logged in as HR.</p>

      <button
        onClick={handleLogout}
        style={{
          marginTop: "20px",
          padding: "12px 24px",
          backgroundColor: "#dc2626",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
        }}
      >
        Logout
      </button>
    </div>
  );
}
