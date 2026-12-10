import { useCallback, useEffect, useState } from "react";

import {
  getAllAttendance,
  type Attendance as AttendanceRecord,
} from "../../api/attendance";

import {
  getEmployees,
  type Employee,
} from "../../api/employees";

import "./Attendance.css";

export default function Attendance() {

  // STATE MANAGEMENT
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [attendanceDate, setAttendanceDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LOAD EMPLOYEES
  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const firstPage = await getEmployees(1, 10);
        const allEmployees = [...firstPage.employees];

        for (let page = 2; page <= firstPage.total_pages; page++) {
          const result = await getEmployees(page, 10);
          allEmployees.push(...result.employees);
        }

        setEmployees(allEmployees);
      } catch (err) {
        console.error("Failed to load employees:", err);
      }
    };

    void loadEmployees();
  }, []);

  // LOAD ATTENDANCE RECORDS
  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getAllAttendance(
        employeeId ? Number(employeeId) : undefined,
        attendanceDate || undefined
      );

      setRecords(result);
    } catch (err) {
      console.error("Attendance API error:", err);
      setError("Failed to load attendance records.");
    } finally {
      setLoading(false);
    }
  }, [employeeId, attendanceDate]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  // GET EMPLOYEE NAME
  const getEmployeeName = (id: number) => {
    const employee = employees.find((item) => item.id === id);

    return employee
      ? `${employee.first_name} ${employee.last_name}`
      : `Employee #${id}`;
  };

  // FORMAT CHECK-IN AND CHECK-OUT TIME
  const formatTime = (value: string | null) => {
    if (!value) return "-";

    return new Date(value).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // FILTER BY ATTENDANCE STATUS
  const filteredRecords = records.filter(
    (record) =>
      statusFilter === "all" ||
      record.status === statusFilter
  );

  // ATTENDANCE STATISTICS
  const presentCount = records.filter(
    (record) => record.status === "PRESENT"
  ).length;

  const absentCount = records.filter(
    (record) => record.status === "ABSENT"
  ).length;

  const halfDayCount = records.filter(
    (record) => record.status === "HALF_DAY"
  ).length;

  const lateCount = records.filter(
    (record) => record.late_arrival
  ).length;

  // RESET FILTERS
  const resetFilters = () => {
    setEmployeeId("");
    setAttendanceDate("");
    setStatusFilter("all");
  };

  return (
    <div className="attendance-page">

      {/* PAGE HEADER */}
      <div className="attendance-header">
        <h1>Attendance Management</h1>
        <p>View and monitor employee attendance records</p>
      </div>

      {/* SUMMARY CARDS */}
      <div className="attendance-summary">

        <div className="attendance-card">
          <span>Total Records</span>
          <h2>{records.length}</h2>
        </div>

        <div className="attendance-card present">
          <span>Present</span>
          <h2>{presentCount}</h2>
        </div>

        <div className="attendance-card absent">
          <span>Absent</span>
          <h2>{absentCount}</h2>
        </div>

        <div className="attendance-card half-day">
          <span>Half Day</span>
          <h2>{halfDayCount}</h2>
        </div>

        <div className="attendance-card late">
          <span>Late Arrivals</span>
          <h2>{lateCount}</h2>
        </div>

      </div>

      {/* ATTENDANCE CONTENT */}
      <div className="attendance-content">

        {/* FILTERS */}
        <div className="attendance-toolbar">

          <select
            aria-label="Filter by employee"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
          >
            <option value="">All Employees</option>

            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.first_name} {employee.last_name}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Attendance date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
          />

          <select
            aria-label="Attendance status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="HALF_DAY">Half Day</option>
          </select>

          <button
            type="button"
            className="attendance-reset-btn"
            onClick={resetFilters}
          >
            Reset
          </button>

          <button
            type="button"
            className="attendance-refresh-btn"
            onClick={() => void loadAttendance()}
            disabled={loading}
          >
            Refresh
          </button>

        </div>

        {/* LOADING AND ERROR */}
        {loading && <p>Loading attendance records...</p>}

        {error && (
          <p className="attendance-error">{error}</p>
        )}

        {/* ATTENDANCE TABLE */}
        {!loading && !error && (
          <div className="attendance-table-wrapper">

            <table className="attendance-table">

              <thead>
                <tr>
                  <th>Employee Name</th>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Working Hours</th>
                  <th>Status</th>
                  <th>Late Arrival</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>

                    <td>
                      {getEmployeeName(record.employee_id)}
                    </td>

                    <td>{record.attendance_date}</td>

                    <td>{formatTime(record.check_in)}</td>

                    <td>{formatTime(record.check_out)}</td>

                    <td>
                      {record.working_hours !== null
                        ? `${record.working_hours.toFixed(2)} hrs`
                        : "-"}
                    </td>

                    <td>
                      <span
                        className={
                          `attendance-status ${record.status.toLowerCase()}`
                        }
                      >
                        {record.status.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td>
                      <span
                        className={
                          record.late_arrival
                            ? "attendance-late"
                            : "attendance-on-time"
                        }
                      >
                        {record.late_arrival ? "Yes" : "No"}
                      </span>
                    </td>

                  </tr>
                ))}

                {filteredRecords.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="attendance-empty"
                    >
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