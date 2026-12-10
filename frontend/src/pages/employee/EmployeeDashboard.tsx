import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Clock,
  LogIn,
  LogOut,
  CalendarDays,
  Wallet,
} from "lucide-react";

import {
  checkIn,
  checkOut,
  getMyAttendance,
  type Attendance,
} from "../../api/attendance";

import "./EmployeeDashboard.css";

export default function EmployeeDashboard() {

  const navigate = useNavigate();

  /* =====================================
     STATE MANAGEMENT
  ===================================== */

  const [records, setRecords] =
    useState<Attendance[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [processing, setProcessing] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  /* =====================================
     GET TODAY'S LOCAL DATE
  ===================================== */

  const now = new Date();

  const today =
    `${now.getFullYear()}-` +
    `${String(now.getMonth() + 1).padStart(2, "0")}-` +
    `${String(now.getDate()).padStart(2, "0")}`;

  /* =====================================
     TODAY'S ATTENDANCE
  ===================================== */

  const todayAttendance = records.find(
    (record) =>
      record.attendance_date === today
  );

  /* =====================================
     LOAD ATTENDANCE HISTORY
  ===================================== */

  const loadAttendance = async () => {

    setLoading(true);
    setError("");

    try {

      const response =
        await getMyAttendance();

      setRecords(response);

    } catch (err) {

      console.error(err);

      setError(
        "Failed to load attendance records."
      );

    } finally {

      setLoading(false);

    }
  };

  useEffect(() => {

    void loadAttendance();

  }, []);

  /* =====================================
     HANDLE API ERRORS
  ===================================== */

  const getErrorMessage = (
    err: unknown
  ) => {

    const apiError = err as {
      response?: {
        data?: {
          detail?: string;
        };
      };
    };

    const detail =
      apiError.response?.data?.detail;

    return typeof detail === "string"
      ? detail
      : "Something went wrong. Please try again.";
  };

  /* =====================================
     EMPLOYEE CHECK-IN
  ===================================== */

  const handleCheckIn = async () => {

    setProcessing(true);
    setMessage("");
    setError("");

    try {

      const record = await checkIn();

      setRecords((previous) => [

        record,

        ...previous.filter(
          (item) => item.id !== record.id
        ),

      ]);

      setMessage(
        "Checked in successfully!"
      );

    } catch (err) {

      setError(
        getErrorMessage(err)
      );

    } finally {

      setProcessing(false);

    }
  };

  /* =====================================
     EMPLOYEE CHECK-OUT
  ===================================== */

  const handleCheckOut = async () => {

    setProcessing(true);
    setMessage("");
    setError("");

    try {

      const record = await checkOut();

      setRecords((previous) => [

        record,

        ...previous.filter(
          (item) => item.id !== record.id
        ),

      ]);

      setMessage(
        "Checked out successfully!"
      );

    } catch (err) {

      setError(
        getErrorMessage(err)
      );

    } finally {

      setProcessing(false);

    }
  };

  /* =====================================
     FORMAT TIME
  ===================================== */

  const formatTime = (
    value?: string | null
  ) => {

    if (!value) return "-";

    return new Date(value).toLocaleTimeString(
      "en-IN",
      {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }
    );
  };

  /* =====================================
     MY SALARY NAVIGATION - NEW
  ===================================== */

  const handleMySalary = () => {

    navigate("/employee/salary");

  };

  /* =====================================
     LOGOUT
  ===================================== */

  const handleLogout = () => {

    sessionStorage.removeItem(
      "access_token"
    );

    sessionStorage.removeItem(
      "user"
    );

    navigate("/login", {
      replace: true,
    });
  };

  /* =====================================
     EMPLOYEE DASHBOARD UI
  ===================================== */

  return (

    <div className="employee-dashboard">

      {/* HEADER */}

      <div className="employee-header">

        <div>

          <h1>Employee Dashboard</h1>

          <p>
            Welcome to the HR Management System.
          </p>

        </div>

        {/* HEADER ACTIONS - UPDATED */}

        <div className="employee-header-actions">

          {/* MY SALARY BUTTON - NEW */}

          <button
            className="employee-salary-btn"
            onClick={handleMySalary}
            disabled={processing}
          >

            <Wallet size={18} />

            My Salary

          </button>

          {/* LOGOUT BUTTON */}

          <button
            className="employee-logout"
            onClick={handleLogout}
          >

            <LogOut size={18} />

            Logout

          </button>

        </div>

      </div>

      {/* TODAY'S ATTENDANCE */}

      <div className="employee-attendance-card">

        <h2>

          <CalendarDays size={22} />

          Today's Attendance

        </h2>

        <p>

          {new Date().toLocaleDateString(
            "en-IN",
            {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }
          )}

        </p>

        <div className="employee-attendance-summary">

          {/* CHECK-IN TIME */}

          <div className="employee-stat-card">

            <span>Check-In Time</span>

            <h3>

              {formatTime(
                todayAttendance?.check_in
              )}

            </h3>

          </div>

          {/* CHECK-OUT TIME */}

          <div className="employee-stat-card">

            <span>Check-Out Time</span>

            <h3>

              {formatTime(
                todayAttendance?.check_out
              )}

            </h3>

          </div>

          {/* WORKING HOURS */}

          <div className="employee-stat-card">

            <span>Working Hours</span>

            <h3>

              {todayAttendance?.working_hours != null

                ? `${todayAttendance.working_hours.toFixed(2)} hrs`

                : "-"}

            </h3>

          </div>

          {/* ATTENDANCE STATUS */}

          <div className="employee-stat-card">

            <span>Attendance Status</span>

            <h3>

              {todayAttendance?.status.replaceAll(
                "_",
                " "
              ) || "Not Checked In"}

            </h3>

          </div>

        </div>

        {/* ATTENDANCE BUTTONS */}

        <div className="employee-attendance-actions">

          {/* CHECK-IN BUTTON */}

          <button
            className="employee-checkin-btn"
            onClick={handleCheckIn}
            disabled={
              loading ||
              processing ||
              !!todayAttendance?.check_in
            }
          >

            <LogIn size={18} />

            Check In

          </button>

          {/* CHECK-OUT BUTTON */}

          <button
            className="employee-checkout-btn"
            onClick={handleCheckOut}
            disabled={
              loading ||
              processing ||
              !todayAttendance?.check_in ||
              !!todayAttendance?.check_out
            }
          >

            <LogOut size={18} />

            Check Out

          </button>

        </div>

        {/* SUCCESS MESSAGE */}

        {message && (

          <p className="employee-success">

            {message}

          </p>

        )}

        {/* ERROR MESSAGE */}

        {error && (

          <p className="employee-error">

            {error}

          </p>

        )}

      </div>

      {/* ATTENDANCE HISTORY */}

      <div className="employee-history">

        <h2>

          <Clock size={22} />

          Attendance History

        </h2>

        {loading ? (

          <p>Loading attendance records...</p>

        ) : (

          <div className="employee-table-wrapper">

            <table className="employee-attendance-table">

              <thead>

                <tr>

                  <th>Date</th>

                  <th>Check In</th>

                  <th>Check Out</th>

                  <th>Working Hours</th>

                  <th>Status</th>

                  <th>Late Arrival</th>

                </tr>

              </thead>

              <tbody>

                {records.map((record) => (

                  <tr key={record.id}>

                    <td>

                      {record.attendance_date}

                    </td>

                    <td>

                      {formatTime(
                        record.check_in
                      )}

                    </td>

                    <td>

                      {formatTime(
                        record.check_out
                      )}

                    </td>

                    <td>

                      {record.working_hours != null

                        ? `${record.working_hours.toFixed(2)} hrs`

                        : "-"}

                    </td>

                    <td>

                      <span
                        className={
                          `employee-status ${record.status.toLowerCase()}`
                        }
                      >

                        {record.status.replaceAll(
                          "_",
                          " "
                        )}

                      </span>

                    </td>

                    <td>

                      {record.late_arrival
                        ? "Yes"
                        : "No"}

                    </td>

                  </tr>

                ))}

                {/* EMPTY RECORDS */}

                {records.length === 0 && (

                  <tr>

                    <td colSpan={6}>

                      No attendance records found.

                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>

  );
}