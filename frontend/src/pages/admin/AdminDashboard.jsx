import { useEffect, useState } from "react";
import { Users, Building2, CalendarDays, ClipboardCheck, } from "lucide-react";
import { getAdminDashboard, } from "../../api/dashboard";
import "./AdminDashboard.css";
export default function AdminDashboard() {
    // Temporary debugging message
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    /* =====================================
       LOAD DASHBOARD DATA
    ===================================== */
    useEffect(() => {
        let active = true;
        const loadDashboard = async () => {
            try {
                const data = await getAdminDashboard();
                if (active) {
                    setDashboard(data);
                }
            }
            catch (err) {
                console.error("Dashboard API error:", err);
                if (active) {
                    setError("Failed to load dashboard statistics.");
                }
            }
            finally {
                if (active) {
                    setLoading(false);
                }
            }
        };
        void loadDashboard();
        return () => {
            active = false;
        };
    }, []);
    /* =====================================
       RENDER DASHBOARD
    ===================================== */
    return (<>
      <header className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome to your HR Management System</p>
        </div>
      </header>

      <section>
        <h2>Dashboard Overview</h2>

        {loading && (<p>Loading dashboard statistics...</p>)}

        {error && (<p style={{ color: "red" }}>
            {error}
          </p>)}

        {dashboard && (<div className="dashboard-stats">

            {/* TOTAL EMPLOYEES */}
            <div className="stat-card">
              <Users size={28}/>

              <h3>Total Employees</h3>

              <h2>{dashboard.total_employees}</h2>

              <p>
                {dashboard.active_employees} Active |
                {" "}
                {dashboard.inactive_employees} Inactive
              </p>
            </div>

            {/* DEPARTMENTS */}
            <div className="stat-card">
              <Building2 size={28}/>

              <h3>Departments</h3>

              <h2>{dashboard.total_departments}</h2>

              <p>Total Departments</p>
            </div>

            {/* PENDING LEAVES */}
            <div className="stat-card">
              <CalendarDays size={28}/>

              <h3>Pending Leaves</h3>

              <h2>{dashboard.pending_leaves}</h2>

              <p>
                {dashboard.approved_leaves} Approved Leaves
              </p>
            </div>

            {/* PRESENT TODAY */}
            <div className="stat-card">
              <ClipboardCheck size={28}/>

              <h3>Present Today</h3>

              <h2>{dashboard.present_today}</h2>

              <p>
                {dashboard.not_checked_in_today} Not Checked In
              </p>
            </div>

          </div>)}
      </section>
    </>);
}
