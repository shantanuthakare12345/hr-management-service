import { useCallback, useEffect, useState } from "react";

import {
  CalendarDays,
  RefreshCw,
} from "lucide-react";

import {
  getMonthlyAttendanceSummary,
  type AttendanceSummary,
} from "../../api/attendance";

import {
  getEmployees,
  type Employee,
} from "../../api/employees";

import "./MonthlyAttendance.css";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function MonthlyAttendance() {

  const currentDate = new Date();

  // STATE MANAGEMENT
  const [month, setMonth] = useState(
    currentDate.getMonth() + 1
  );

  const [year, setYear] = useState(
    currentDate.getFullYear()
  );

  const [records, setRecords] = useState<
    AttendanceSummary[]
  >([]);

  const [employees, setEmployees] = useState<
    Employee[]
  >([]);

  const [employeeId, setEmployeeId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [employeeError, setEmployeeError] = useState("");

  // LOAD EMPLOYEES
  useEffect(() => {

    const loadEmployees = async () => {
      try {
        const firstPage = await getEmployees(1, 10);

        const allEmployees = [
          ...firstPage.employees,
        ];

        for (
          let page = 2;
          page <= firstPage.total_pages;
          page++
        ) {
          const response = await getEmployees(
            page,
            10
          );

          allEmployees.push(
            ...response.employees
          );
        }

        setEmployees(allEmployees);

      } catch (err) {
        console.error(err);
        setEmployeeError(
          "Employee names could not be loaded."
        );
      }
    };

    void loadEmployees();

  }, []);

  // LOAD MONTHLY ATTENDANCE REPORT
  const loadReport = useCallback(async () => {

    setLoading(true);
    setError("");

    try {
      const response =
        await getMonthlyAttendanceSummary(
          month,
          year
        );

      setRecords(response);

    } catch (err) {
      console.error(err);

      setRecords([]);

      setError(
        "Failed to load monthly attendance report."
      );

    } finally {
      setLoading(false);
    }

  }, [month, year]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  // GET EMPLOYEE NAME
  const getEmployeeName = (id: number) => {

    const employee = employees.find(
      (item) => item.id === id
    );

    return employee
      ? `${employee.first_name} ${employee.last_name}`
      : `Employee #${id}`;
  };

  // GET EMPLOYEE CODE
  const getEmployeeCode = (id: number) => {

    const employee = employees.find(
      (item) => item.id === id
    );

    return employee?.employee_code || "-";
  };

  // FILTER EMPLOYEES
  const filteredRecords = records.filter(
    (record) =>
      !employeeId ||
      record.employee_id === Number(employeeId)
  );

  // CALCULATE TOTAL PRESENT DAYS
  const totalPresentDays = filteredRecords.reduce(
    (total, record) =>
      total + record.present_days,
    0
  );

  // CALCULATE TOTAL ABSENT DAYS
  const totalAbsentDays = filteredRecords.reduce(
    (total, record) =>
      total + record.absent_days,
    0
  );

  // CALCULATE TOTAL HALF DAYS
  const totalHalfDays = filteredRecords.reduce(
    (total, record) =>
      total + record.half_days,
    0
  );

  // CALCULATE TOTAL LATE ARRIVALS
  const totalLateArrivals = filteredRecords.reduce(
    (total, record) =>
      total + record.late_arrivals,
    0
  );

  // CALCULATE TOTAL WORKING HOURS
  const totalWorkingHours = filteredRecords.reduce(
    (total, record) =>
      total + record.total_working_hours,
    0
  );

  // RESET FILTERS
  const handleReset = () => {
    const today = new Date();

    setMonth(today.getMonth() + 1);
    setYear(today.getFullYear());
    setEmployeeId("");
  };

  return (
    <div className="monthly-attendance-page">

      {/* PAGE HEADER */}
      <div className="monthly-attendance-header">

        <h1>Monthly Attendance Report</h1>

        <p>
          View employee attendance summaries by month
          and year
        </p>

      </div>

      {/* SUMMARY CARDS */}
      <div className="monthly-summary">

        <div className="monthly-card">
          <span>Total Employees</span>
          <h2>{filteredRecords.length}</h2>
        </div>

        <div className="monthly-card present">
          <span>Present Days</span>
          <h2>{totalPresentDays}</h2>
        </div>

        <div className="monthly-card absent">
          <span>Absent Days</span>
          <h2>{totalAbsentDays}</h2>
        </div>

        <div className="monthly-card half-day">
          <span>Half Days</span>
          <h2>{totalHalfDays}</h2>
        </div>

        <div className="monthly-card late">
          <span>Late Arrivals</span>
          <h2>{totalLateArrivals}</h2>
        </div>

        <div className="monthly-card hours">
          <span>Total Working Hours</span>
          <h2>
            {totalWorkingHours.toFixed(2)}
          </h2>
        </div>

      </div>

      {/* REPORT CONTENT */}
      <div className="monthly-content">

        {/* FILTERS */}
        <div className="monthly-toolbar">

          <select
            aria-label="Select month"
            value={month}
            onChange={(e) =>
              setMonth(Number(e.target.value))
            }
          >
            {months.map((item, index) => (
              <option
                key={item}
                value={index + 1}
              >
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Select year"
            value={year}
            onChange={(e) =>
              setYear(Number(e.target.value))
            }
          >
            {Array.from(
              { length: 101 },
              (_, index) => 2000 + index
            ).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Select employee"
            value={employeeId}
            onChange={(e) =>
              setEmployeeId(e.target.value)
            }
          >
            <option value="">
              All Employees
            </option>

            {employees
              .filter((employee) => employee.is_active)
              .map((employee) => (
                <option
                  key={employee.id}
                  value={employee.id}
                >
                  {employee.first_name}{" "}
                  {employee.last_name}
                </option>
              ))}
          </select>

          <button
            type="button"
            className="monthly-reset-btn"
            onClick={handleReset}
          >
            Reset
          </button>

          <button
            type="button"
            className="monthly-refresh-btn"
            onClick={() => void loadReport()}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {/* REPORT PERIOD */}
        <div className="monthly-report-period">

          <CalendarDays size={20} />

          <h2>
            {months[month - 1]} {year}
          </h2>

        </div>

        {/* LOADING STATE */}
        {loading && (
          <p>Loading monthly attendance report...</p>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <p className="monthly-error">
            {error}
          </p>
        )}

        {employeeError && (
          <p className="monthly-error">
            {employeeError}
          </p>
        )}

        {/* ATTENDANCE SUMMARY TABLE */}
        {!loading && !error && (

          <div className="monthly-table-wrapper">

            <table className="monthly-table">

              <thead>
                <tr>
                  <th>Employee Code</th>
                  <th>Employee Name</th>
                  <th>Total Records</th>
                  <th>Present Days</th>
                  <th>Absent Days</th>
                  <th>Half Days</th>
                  <th>Late Arrivals</th>
                  <th>Working Hours</th>
                </tr>
              </thead>

              <tbody>

                {filteredRecords.map((record) => (
                  <tr key={record.employee_id}>

                    <td>
                      {getEmployeeCode(
                        record.employee_id
                      )}
                    </td>

                    <td>
                      {getEmployeeName(
                        record.employee_id
                      )}
                    </td>

                    <td>
                      {record.total_records}
                    </td>

                    <td className="monthly-present">
                      {record.present_days}
                    </td>

                    <td className="monthly-absent">
                      {record.absent_days}
                    </td>

                    <td className="monthly-half-day">
                      {record.half_days}
                    </td>

                    <td className="monthly-late">
                      {record.late_arrivals}
                    </td>

                    <td>
                      {record.total_working_hours.toFixed(2)} hrs
                    </td>

                  </tr>
                ))}

                {filteredRecords.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="monthly-empty"
                    >
                      No attendance records found.
                    </td>
                  </tr>
                )}

              </tbody>

              {/* TOTAL SUMMARY ROW */}
              {filteredRecords.length > 0 && (
                <tfoot>
                  <tr>

                    <td colSpan={2}>
                      Total
                    </td>

                    <td>
                      {filteredRecords.reduce(
                        (total, record) =>
                          total + record.total_records,
                        0
                      )}
                    </td>

                    <td>{totalPresentDays}</td>

                    <td>{totalAbsentDays}</td>

                    <td>{totalHalfDays}</td>

                    <td>{totalLateArrivals}</td>

                    <td>
                      {totalWorkingHours.toFixed(2)} hrs
                    </td>

                  </tr>
                </tfoot>
              )}

            </table>

          </div>

        )}

      </div>

    </div>
  );
}