import {
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Settings,
  ChartBar,
  Wallet,
  UserCog,
  LogOut,
} from "lucide-react";

import "./AdminDashboard.css";


export default function AdminLayout() {

  const navigate = useNavigate();

  /* =====================================
     LOGOUT
  ===================================== */

  const handleLogout = () => {

    sessionStorage.removeItem("access_token");

    sessionStorage.removeItem("user");

    navigate("/login", {
      replace: true
    });

  };


  /* =====================================
     ADMIN LAYOUT
  ===================================== */

  return (

    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <h2>HR Management</h2>

        <nav aria-label="Admin navigation">

          {/* DASHBOARD */}

          <NavLink to="/admin/dashboard">

            <LayoutDashboard size={18} />

            Dashboard

          </NavLink>


          {/* EMPLOYEES */}

          <NavLink to="/admin/employees">

            <Users size={18} />

            Employees

          </NavLink>


          {/* DEPARTMENTS */}

          <NavLink to="/admin/departments">

            <Building2 size={18} />

            Departments

          </NavLink>


          {/* LEAVE MANAGEMENT */}

          <NavLink to="/admin/leaves">

            <CalendarDays size={18} />

            Leave Management

          </NavLink>


          {/* LEAVE BALANCE MANAGEMENT */}

          <NavLink to="/admin/leave-balances">

            <CalendarDays size={18} />

            Leave Balances

          </NavLink>


          {/* ATTENDANCE */}

          <NavLink to="/admin/attendance">

            <ClipboardCheck size={18} />

            Attendance

          </NavLink>


          {/* ATTENDANCE POLICIES */}

          <NavLink to="/admin/attendance-policies">

            <Settings size={18} />

            Attendance Policies

          </NavLink>


          {/* MONTHLY ATTENDANCE REPORT */}

          <NavLink to="/admin/monthly-attendance">

            <ChartBar size={18} />

            Monthly Attendance

          </NavLink>


          {/* PAYROLL */}

          <NavLink to="/admin/payroll">

            <Wallet size={18} />

            Payroll

          </NavLink>


          {/* USER MANAGEMENT - NEWLY ENABLED */}

          <NavLink to="/admin/users">

            <UserCog size={18} />

            User Management

          </NavLink>

        </nav>


        {/* LOGOUT */}

        <button
          type="button"
          onClick={handleLogout}
          className="admin-logout"
        >

          <LogOut size={18} />

          Logout

        </button>

      </aside>


      {/* MAIN PAGE CONTENT */}

      <main className="admin-main">

        <Outlet />

      </main>

    </div>

  );

}