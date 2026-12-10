import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/auth/Login";

import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";

// Employee Management
import Employees from "./pages/admin/Employees";
import AddEmployee from "./pages/admin/AddEmployee";
import EditEmployee from "./pages/admin/EditEmployee";

// Department Management
import Departments from "./pages/admin/Departments";
import AddDepartment from "./pages/admin/AddDepartment";
import EditDepartment from "./pages/admin/EditDepartment";

// Leave Management
import LeaveApprovals from "./pages/admin/LeaveApprovals";
import LeaveBalances from "./pages/admin/LeaveBalances";

// Attendance Management
import Attendance from "./pages/admin/Attendance";

// Attendance Policy Management
import AttendancePolicies from "./pages/admin/AttendancePolicies";

// Monthly Attendance Report
import MonthlyAttendance from "./pages/admin/MonthlyAttendance";

// Payroll Management
import Payroll from "./pages/admin/Payroll";

// User Management - NEW
import Users from "./pages/admin/Users";
import AddUser from "./pages/admin/AddUser";
import EditUser from "./pages/admin/EditUser";
import ResetUserPassword from "./pages/admin/ResetUserPassword";

// Employee Salary History
import Salary from "./pages/employee/Salary";

// HR and Employee Dashboard
import HRDashboard from "./pages/hr/HRDashboard";
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";

// Protected Route
import ProtectedRoute from "./routes/ProtectedRoute";


function App() {

  return (

    <BrowserRouter>

      <Routes>

        {/* Default route */}

        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Public login route */}

        <Route
          path="/login"
          element={<Login />}
        />


        {/* =====================================
            ADMIN PROTECTED ROUTES
        ====================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]} />
          }
        >

          {/* Shared Admin layout */}

          <Route element={<AdminLayout />}>

            {/* Admin Dashboard */}

            <Route
              path="/admin/dashboard"
              element={<AdminDashboard />}
            />

            {/* Employee Management */}

            <Route
              path="/admin/employees"
              element={<Employees />}
            />

            {/* Add Employee */}

            <Route
              path="/admin/employees/add"
              element={<AddEmployee />}
            />

            {/* Edit Employee */}

            <Route
              path="/admin/employees/edit/:employeeId"
              element={<EditEmployee />}
            />

            {/* Department Management */}

            <Route
              path="/admin/departments"
              element={<Departments />}
            />

            {/* Add Department */}

            <Route
              path="/admin/departments/add"
              element={<AddDepartment />}
            />

            {/* Edit Department */}

            <Route
              path="/admin/departments/edit/:departmentId"
              element={<EditDepartment />}
            />

            {/* Leave Management */}

            <Route
              path="/admin/leaves"
              element={<LeaveApprovals />}
            />

            {/* Leave Balances */}

            <Route
              path="/admin/leave-balances"
              element={<LeaveBalances />}
            />

            {/* Attendance Management */}

            <Route
              path="/admin/attendance"
              element={<Attendance />}
            />

            {/* Attendance Policy Management */}

            <Route
              path="/admin/attendance-policies"
              element={<AttendancePolicies />}
            />

            {/* Monthly Attendance Report */}

            <Route
              path="/admin/monthly-attendance"
              element={<MonthlyAttendance />}
            />

            {/* Payroll Management */}

            <Route
              path="/admin/payroll"
              element={<Payroll />}
            />


            {/* =====================================
                USER MANAGEMENT - NEW
            ====================================== */}

            {/* User Management Dashboard */}

            <Route
              path="/admin/users"
              element={<Users />}
            />

            {/* Add User */}

            <Route
              path="/admin/users/add"
              element={<AddUser />}
            />

            {/* Edit User */}

            <Route
              path="/admin/users/edit/:userId"
              element={<EditUser />}
            />

            {/* Reset User Password */}

            <Route
              path="/admin/users/reset-password/:userId"
              element={<ResetUserPassword />}
            />

          </Route>

        </Route>


        {/* =====================================
            HR PROTECTED ROUTES
        ====================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["HR"]} />
          }
        >

          {/* HR Dashboard */}

          <Route
            path="/hr/dashboard"
            element={<HRDashboard />}
          />

        </Route>


        {/* =====================================
            EMPLOYEE PROTECTED ROUTES
        ====================================== */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["EMPLOYEE"]} />
          }
        >

          {/* Employee Dashboard */}

          <Route
            path="/employee/dashboard"
            element={<EmployeeDashboard />}
          />

          {/* Employee Salary History */}

          <Route
            path="/employee/salary"
            element={<Salary />}
          />

        </Route>


        {/* =====================================
            UNKNOWN ROUTES
        ====================================== */}

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>

    </BrowserRouter>

  );

}

export default App;