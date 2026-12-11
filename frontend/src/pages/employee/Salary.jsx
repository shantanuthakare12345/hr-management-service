import { useEffect, useState, useRef } from "react";

import { useNavigate } from "react-router-dom";

import {
  Home,
  UserRound,
  Clock,
  CalendarDays,
  CalendarRange,
  Wallet,
  Receipt,
  Settings,
  LogOut,
  IndianRupee,
  CheckCircle,
  Eye,
  RefreshCw,
  X,
  Download,
  LoaderCircle,
} from "lucide-react";

import {
  getMyPayrolls,
  downloadPayslip,
} from "../../api/payroll";

import "./EmployeeDashboard.css";
import "./Salary.css";

/* =====================================
   COMPANY CONFIGURATION
===================================== */

const company = {
  name: "ABC Technologies",
  subtitle: "HR Management",
};

/* =====================================
   MONTHS
===================================== */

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

/* =====================================
   SIDEBAR NAVIGATION
===================================== */

const navigation = [
  ["dashboard", "Dashboard", Home],
  ["profile", "My Profile", UserRound],
  ["attendance", "Attendance", Clock],
  ["leaves", "Leaves", CalendarDays],
  ["salary", "Salary", Wallet],
  ["expenses", "Expenses", Receipt],
  ["holidays", "Holidays", CalendarRange],
  ["settings", "Settings", Settings],
];

/* =====================================
   COMPANY LOGO
===================================== */

function CompanyLogo() {
  return (
    <svg
      viewBox="0 0 48 48"
      width="46"
      height="46"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="salaryCompanyLogoGradient"
          x1="0%"
          y1="100%"
          x2="100%"
          y2="0%"
        >
          <stop offset="0%" stopColor="#00b7ff" />

          <stop offset="100%" stopColor="#0047ff" />
        </linearGradient>
      </defs>

      <path
        d="M7 39 L21 10 Q24 4 28 10 L41 39"
        fill="none"
        stroke="url(#salaryCompanyLogoGradient)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M14 29 L34 29"
        stroke="#0066ff"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* =====================================
   EMPLOYEE SALARY COMPONENT
===================================== */

export default function Salary() {
  const navigate = useNavigate();

  /* =====================================
     STATE MANAGEMENT
  ===================================== */

  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [selectedSalary, setSelectedSalary] =
    useState(null);

  /* DOWNLOAD STATE */

  const [downloadingId, setDownloadingId] =
    useState(null);

  const [downloadError, setDownloadError] =
    useState("");

  const [downloadSuccess, setDownloadSuccess] =
    useState("");

  const downloadLock = useRef(false);

  const dialogRef = useRef(null);

  const tableRef = useRef(null);

  /* =====================================
     FILTERS
  ===================================== */

  const [monthFilter, setMonthFilter] =
    useState("all");

  const [yearFilter, setYearFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("all");

  /* SCROLLING */

  const [visibleCount, setVisibleCount] =
    useState(20);

  /* =====================================
     FORMAT CURRENCY
  ===================================== */

  const formatCurrency = (value) => {
    if (value === null || value === undefined) {
      return "—";
    }

    return Number(value).toLocaleString(
      "en-IN",
      {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    );
  };

  /* =====================================
     FORMAT DATE
  ===================================== */

  const formatDate = (value) => {
    if (!value) return "-";

    const parts = String(value)
      .slice(0, 10)
      .split("-");

    if (parts.length !== 3) {
      return value;
    }

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  /* =====================================
     FORMAT PAYMENT METHOD
  ===================================== */

  const formatPaymentMethod = (method) => {
    switch (method) {
      case "BANK_TRANSFER":
        return "Bank Transfer";

      case "CASH":
        return "Cash";

      case "CHEQUE":
        return "Cheque";

      default:
        return method || "-";
    }
  };

  /* =====================================
     LOAD SALARY RECORDS
  ===================================== */

  const loadSalaryRecords = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getMyPayrolls();

      const visibleRecords = response.filter(
        (record) =>
          record.status === "APPROVED" ||
          record.status === "PAID"
      );

      visibleRecords.sort(
        (a, b) =>
          b.payroll_year - a.payroll_year ||
          b.payroll_month - a.payroll_month
      );

      setRecords(visibleRecords);

      setVisibleCount(20);
    } catch (err) {
      setRecords([]);

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to load salary records."
      );
    } finally {
      setLoading(false);
    }
  };

  /* LOAD DATA ON PAGE OPEN */

  useEffect(() => {
    void loadSalaryRecords();
  }, []);

  /* =====================================
     RESET SCROLL ON FILTER CHANGE
  ===================================== */

  useEffect(() => {
    setVisibleCount(20);

    if (tableRef.current) {
      tableRef.current.scrollTop = 0;
    }
  }, [monthFilter, yearFilter, statusFilter]);

  /* =====================================
     SALARY DETAILS POPUP
  ===================================== */

  useEffect(() => {
    const dialog = dialogRef.current;

    if (
      selectedSalary &&
      dialog &&
      !dialog.open
    ) {
      dialog.showModal();
    }

    if (!selectedSalary && dialog?.open) {
      dialog.close();
    }
  }, [selectedSalary]);

  /* =====================================
     DOWNLOAD PAYSLIP
  ===================================== */

  const handleDownloadPayslip = async (
    record
  ) => {
    if (downloadLock.current) return;

    setDownloadError("");
    setDownloadSuccess("");

    if (
      record.status !== "APPROVED" &&
      record.status !== "PAID"
    ) {
      setDownloadError(
        "Payslip is not available for this record."
      );

      return;
    }

    downloadLock.current = true;

    setDownloadingId(record.id);

    try {
      await downloadPayslip(
        record.id,
        record.employee_id,
        record.payroll_month,
        record.payroll_year
      );

      setDownloadSuccess(
        `Payslip download started for ${
          months[record.payroll_month - 1]
        } ${record.payroll_year}.`
      );
    } catch (err) {
      const detail = err.response?.data?.detail;

      setDownloadError(
        typeof detail === "string"
          ? detail
          : err.message ||
              "Unable to download payslip."
      );
    } finally {
      downloadLock.current = false;

      setDownloadingId(null);
    }
  };

  /* =====================================
     SALARY SUMMARY
  ===================================== */

  const latestSalary = records[0];

  const paidRecords = records.filter(
    (record) => record.status === "PAID"
  );

  const approvedRecords = records.filter(
    (record) => record.status === "APPROVED"
  );

  const totalSalaryReceived = paidRecords.reduce(
    (total, record) =>
      total + Number(record.net_salary || 0),
    0
  );

  const pendingSalary = approvedRecords.reduce(
    (total, record) =>
      total + Number(record.net_salary || 0),
    0
  );

  /* =====================================
     AVAILABLE PAYROLL YEARS
  ===================================== */

  const availableYears = Array.from(
    new Set(
      records.map(
        (record) => record.payroll_year
      )
    )
  ).sort((a, b) => b - a);

  /* =====================================
     FILTER SALARY RECORDS
  ===================================== */

  const filteredRecords = records.filter(
    (record) => {
      const matchesMonth =
        monthFilter === "all" ||
        Number(record.payroll_month) ===
          Number(monthFilter);

      const matchesYear =
        yearFilter === "all" ||
        Number(record.payroll_year) ===
          Number(yearFilter);

      const matchesStatus =
        statusFilter === "all" ||
        record.status === statusFilter;

      return (
        matchesMonth &&
        matchesYear &&
        matchesStatus
      );
    }
  );

  /* =====================================
     CLEAR FILTERS
  ===================================== */

  const handleReset = () => {
    setMonthFilter("all");

    setYearFilter("all");

    setStatusFilter("all");

    setVisibleCount(20);

    if (tableRef.current) {
      tableRef.current.scrollTop = 0;
    }
  };

  /* =====================================
     LOAD NEXT 20 RECORDS
  ===================================== */

  const handleScroll = (event) => {
    const element = event.currentTarget;

    const remaining =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    if (remaining < 60) {
      setVisibleCount((previous) =>
        Math.min(
          previous + 20,
          filteredRecords.length
        )
      );
    }
  };

  /* =====================================
     SIDEBAR NAVIGATION
  ===================================== */

  const handleNavigation = (key) => {
    if (key === "salary") return;

    navigate("/employee/dashboard", {
      state: {
        view: key,
      },
    });
  };

  /* =====================================
     LOGOUT
  ===================================== */

  const handleLogout = () => {
    sessionStorage.removeItem("access_token");

    sessionStorage.removeItem("user");

    navigate("/login", {
      replace: true,
    });
  };

  /* =====================================
     VIEW SALARY DETAILS
  ===================================== */

  const handleViewDetails = (record) => {
    setDownloadError("");

    setDownloadSuccess("");

    setSelectedSalary(record);
  };

  /* =====================================
     CLOSE SALARY POPUP
  ===================================== */

  const handleCloseDetails = () => {
    setSelectedSalary(null);
  };

  /* =====================================
     REFRESH SALARY DATA
  ===================================== */

  const handleRefresh = () => {
    setSelectedSalary(null);

    setDownloadError("");

    setDownloadSuccess("");

    void loadSalaryRecords();
  };

  /* =====================================
     SELECTED SALARY DEDUCTIONS
  ===================================== */

  const selectedDeductions = selectedSalary
    ? Number(
        selectedSalary.attendance_deduction || 0
      ) +
      Number(
        selectedSalary.other_deductions || 0
      )
    : 0;

  /* =====================================
     SALARY PAGE UI
  ===================================== */

  return (
    <div className="ed-shell">

      {/* =================================
          SIDEBAR
      ================================= */}

      <aside className="ed-sidebar">

        {/* COMPANY BRANDING */}

        <div className="ed-brand">

          <div className="ed-logo">
            <CompanyLogo />
          </div>

          <div className="ed-brand-text">

            <strong>{company.name}</strong>

            <span>{company.subtitle}</span>

          </div>

        </div>

        {/* SIDEBAR NAVIGATION */}

        <nav>

          {navigation.map(
            ([key, name, Icon]) => (

              <button
                key={key}
                className={
                  key === "salary"
                    ? "active"
                    : ""
                }
                title={name}
                aria-label={name}
                onClick={() =>
                  handleNavigation(key)
                }
              >

                <Icon size={22} />

                <span>{name}</span>

              </button>

            )
          )}

        </nav>

        <div className="ed-sidebar-divider" />

        {/* LOGOUT */}

        <button
          className="ed-logout"
          onClick={handleLogout}
          aria-label="Logout"
        >

          <LogOut size={21} />

          <span>Logout</span>

        </button>

      </aside>

      {/* =================================
          MAIN CONTENT
      ================================= */}

      <main className="ed-main salary-page">

        {/* PAGE HEADER */}

        <header className="salary-header">

          <div>

            <h1>My Salary</h1>

            <p>
              View your monthly salary and
              payment history.
            </p>

          </div>

          <button
            type="button"
            className="salary-primary-btn"
            disabled={
              loading ||
              downloadingId !== null
            }
            onClick={handleRefresh}
          >

            <RefreshCw
              size={18}
              className={
                loading ? "salary-spinner" : ""
              }
            />

            {loading
              ? "Loading..."
              : "Refresh"}

          </button>

        </header>

        {/* =================================
            ERROR MESSAGE
        ================================= */}

        {error && (

          <div
            className="salary-error"
            role="alert"
          >
            {error}
          </div>

        )}

        {/* DOWNLOAD ERROR */}

        {downloadError && (

          <div
            className="salary-error salary-download-message"
            role="alert"
          >

            <span>{downloadError}</span>

            <button
              className="salary-message-close"
              aria-label="Dismiss error"
              onClick={() =>
                setDownloadError("")
              }
            >
              <X size={18} />
            </button>

          </div>

        )}

        {/* DOWNLOAD SUCCESS */}

        {downloadSuccess && (

          <div
            className="salary-success salary-download-message"
            role="status"
          >

            <CheckCircle size={20} />

            <span>{downloadSuccess}</span>

            <button
              className="salary-message-close"
              aria-label="Dismiss message"
              onClick={() =>
                setDownloadSuccess("")
              }
            >
              <X size={18} />
            </button>

          </div>

        )}

        {/* =================================
            LOADING STATE
        ================================= */}

        {loading ? (

          <div className="salary-content">

            <p>Loading salary records...</p>

          </div>

        ) : !error && (

          <>

            {/* =================================
                SALARY SUMMARY CARDS
            ================================= */}

            <div className="salary-summary">

              {/* LATEST NET SALARY */}

              <div className="salary-card latest">

                <div className="salary-card-header">

                  <span>Latest Net Salary</span>

                  <Wallet size={24} />

                </div>

                <h2>

                  {latestSalary
                    ? formatCurrency(
                        latestSalary.net_salary
                      )
                    : "—"}

                </h2>

                <p>

                  {latestSalary
                    ? `${
                        months[
                          latestSalary.payroll_month -
                            1
                        ]
                      } ${
                        latestSalary.payroll_year
                      }`
                    : "No salary records"}

                </p>

              </div>

              {/* TOTAL SALARY RECEIVED */}

              <div className="salary-card received">

                <div className="salary-card-header">

                  <span>
                    Total Salary Received
                  </span>

                  <IndianRupee size={24} />

                </div>

                <h2>

                  {formatCurrency(
                    totalSalaryReceived
                  )}

                </h2>

                <p>Total recorded as paid</p>

              </div>

              {/* PENDING SALARY */}

              <div className="salary-card pending">

                <div className="salary-card-header">

                  <span>Pending Payment</span>

                  <Clock size={24} />

                </div>

                <h2>

                  {formatCurrency(pendingSalary)}

                </h2>

                <p>
                  Approved but not yet paid
                </p>

              </div>

              {/* PAID PAYROLL COUNT */}

              <div className="salary-card paid">

                <div className="salary-card-header">

                  <span>Paid Payrolls</span>

                  <CheckCircle size={24} />

                </div>

                <h2>{paidRecords.length}</h2>

                <p>Completed salary payments</p>

              </div>

            </div>

            {/* =================================
                SALARY HISTORY
            ================================= */}

            <section className="salary-content">

              <div className="salary-content-header">

                <h2>

                  <Wallet size={22} />

                  Salary History

                </h2>

                <span>
                  {filteredRecords.length} Records
                </span>

              </div>

              {/* =================================
                  FILTER TOOLBAR
              ================================= */}

              <div className="salary-toolbar">

                {/* MONTH FILTER */}

                <select
                  value={monthFilter}
                  aria-label="Filter by month"
                  onChange={(event) =>
                    setMonthFilter(
                      event.target.value
                    )
                  }
                >

                  <option value="all">
                    All Months
                  </option>

                  {months.map(
                    (month, index) => (

                      <option
                        key={month}
                        value={index + 1}
                      >
                        {month}
                      </option>

                    )
                  )}

                </select>

                {/* YEAR FILTER */}

                <select
                  value={yearFilter}
                  aria-label="Filter by year"
                  onChange={(event) =>
                    setYearFilter(
                      event.target.value
                    )
                  }
                >

                  <option value="all">
                    All Years
                  </option>

                  {availableYears.map(
                    (year) => (

                      <option
                        key={year}
                        value={year}
                      >
                        {year}
                      </option>

                    )
                  )}

                </select>

                {/* STATUS FILTER */}

                <select
                  value={statusFilter}
                  aria-label="Filter by status"
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value
                    )
                  }
                >

                  <option value="all">
                    All Status
                  </option>

                  <option value="APPROVED">
                    Approved
                  </option>

                  <option value="PAID">
                    Paid
                  </option>

                </select>

                {/* CLEAR FILTERS */}

                <button
                  className="salary-secondary-btn"
                  onClick={handleReset}
                >

                  <X size={16} />

                  Clear Filters

                </button>

              </div>

              {/* =================================
                  SALARY TABLE
              ================================= */}

              <div
                className="salary-table-wrapper"
                ref={tableRef}
                onScroll={handleScroll}
              >

                <table className="salary-table">

                  <thead>

                    <tr>

                      <th>Payroll Month</th>

                      <th>Basic Salary</th>

                      <th>Allowances</th>

                      <th>Gross Salary</th>

                      <th>Deductions</th>

                      <th>Net Salary</th>

                      <th>Status</th>

                      <th>Payment Date</th>

                      <th>Actions</th>

                    </tr>

                  </thead>

                  <tbody>

                    {filteredRecords
                      .slice(0, visibleCount)
                      .map((record) => {

                        const deductions =
                          Number(
                            record.attendance_deduction ||
                              0
                          ) +
                          Number(
                            record.other_deductions ||
                              0
                          );

                        return (

                          <tr key={record.id}>

                            {/* PAYROLL MONTH */}

                            <td>

                              {
                                months[
                                  record.payroll_month -
                                    1
                                ]
                              }

                              {" "}

                              {record.payroll_year}

                            </td>

                            {/* BASIC SALARY */}

                            <td>

                              {formatCurrency(
                                record.basic_salary
                              )}

                            </td>

                            {/* ALLOWANCES */}

                            <td>

                              {formatCurrency(
                                record.allowances
                              )}

                            </td>

                            {/* GROSS SALARY */}

                            <td>

                              {formatCurrency(
                                record.gross_salary
                              )}

                            </td>

                            {/* DEDUCTIONS */}

                            <td className="salary-red">

                              {formatCurrency(
                                deductions
                              )}

                            </td>

                            {/* NET SALARY */}

                            <td className="salary-green">

                              {formatCurrency(
                                record.net_salary
                              )}

                            </td>

                            {/* PAYMENT STATUS */}

                            <td>

                              <span
                                className={`salary-status ${record.status.toLowerCase()}`}
                              >
                                {record.status}
                              </span>

                            </td>

                            {/* PAYMENT DATE */}

                            <td>

                              {formatDate(
                                record.payment_date
                              )}

                            </td>

                            {/* ACTIONS */}

                            <td>

                              <div className="salary-row-actions">

                                <button
                                  type="button"
                                  className="salary-view-btn"
                                  onClick={() =>
                                    handleViewDetails(
                                      record
                                    )
                                  }
                                >

                                  <Eye size={16} />

                                  View

                                </button>

                                <button
                                  type="button"
                                  className="salary-download-btn"
                                  disabled={
                                    downloadingId !==
                                    null
                                  }
                                  onClick={() =>
                                    handleDownloadPayslip(
                                      record
                                    )
                                  }
                                  aria-label={`Download payslip for ${
                                    months[
                                      record.payroll_month -
                                        1
                                    ]
                                  } ${
                                    record.payroll_year
                                  }`}
                                >

                                  {downloadingId ===
                                  record.id ? (

                                    <LoaderCircle
                                      size={16}
                                      className="salary-spinner"
                                    />

                                  ) : (

                                    <Download
                                      size={16}
                                    />

                                  )}

                                  PDF

                                </button>

                              </div>

                            </td>

                          </tr>

                        );

                      })}

                    {/* EMPTY RECORDS */}

                    {!filteredRecords.length && (

                      <tr>

                        <td
                          colSpan={9}
                          className="salary-empty"
                        >

                          <Wallet size={36} />

                          <h3>
                            No salary records found
                          </h3>

                          <p>
                            No approved or paid salary
                            records match the selected
                            filters.
                          </p>

                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

              {/* RECORD COUNT */}

              <div className="salary-record-count">

                Showing{" "}

                {Math.min(
                  visibleCount,
                  filteredRecords.length
                )}

                {" of "}

                {filteredRecords.length} records

              </div>

            </section>

          </>

        )}

        {/* =================================
            SALARY DETAILS POPUP
        ================================= */}

        <dialog
          ref={dialogRef}
          className="salary-dialog"
          aria-label="Salary details"
          onCancel={(event) => {
            event.preventDefault();

            handleCloseDetails();
          }}
          onClick={(event) => {
            if (
              event.target === event.currentTarget
            ) {
              handleCloseDetails();
            }
          }}
        >

          {selectedSalary && (

            <div className="salary-modal">

              {/* POPUP HEADER */}

              <div className="salary-details-header">

                <h2>

                  <Receipt size={24} />

                  Salary Details

                </h2>

                <button
                  className="salary-close-btn"
                  aria-label="Close salary details"
                  onClick={handleCloseDetails}
                >
                  <X size={22} />
                </button>

              </div>

              {/* =================================
                  SALARY PERIOD
              ================================= */}

              <div className="salary-period">

                <CalendarDays size={22} />

                <h3>

                  {
                    months[
                      selectedSalary.payroll_month -
                        1
                    ]
                  }

                  {" "}

                  {selectedSalary.payroll_year}

                </h3>

                <span
                  className={`salary-status ${selectedSalary.status.toLowerCase()}`}
                >

                  {selectedSalary.status}

                </span>

              </div>

              {/* =================================
                  EARNINGS AND DEDUCTIONS
              ================================= */}

              <div className="salary-breakdown-grid">

                {/* EARNINGS */}

                <div className="salary-breakdown">

                  <h3>Earnings</h3>

                  {/* BASIC SALARY */}

                  <div className="salary-breakdown-row">

                    <span>Basic Salary</span>

                    <strong>

                      {formatCurrency(
                        selectedSalary.basic_salary
                      )}

                    </strong>

                  </div>

                  {/* ALLOWANCES */}

                  <div className="salary-breakdown-row">

                    <span>Allowances</span>

                    <strong>

                      {formatCurrency(
                        selectedSalary.allowances
                      )}

                    </strong>

                  </div>

                  {/* GROSS SALARY */}

                  <div className="salary-breakdown-row salary-total">

                    <span>Gross Salary</span>

                    <strong className="salary-green">

                      {formatCurrency(
                        selectedSalary.gross_salary
                      )}

                    </strong>

                  </div>

                </div>

                {/* DEDUCTIONS */}

                <div className="salary-breakdown">

                  <h3>Deductions</h3>

                  {/* ATTENDANCE DEDUCTION */}

                  <div className="salary-breakdown-row">

                    <span>
                      Attendance Deduction
                    </span>

                    <strong className="salary-red">

                      {formatCurrency(
                        selectedSalary.attendance_deduction
                      )}

                    </strong>

                  </div>

                  {/* OTHER DEDUCTIONS */}

                  <div className="salary-breakdown-row">

                    <span>
                      Other Deductions
                    </span>

                    <strong className="salary-red">

                      {formatCurrency(
                        selectedSalary.other_deductions
                      )}

                    </strong>

                  </div>

                  {/* TOTAL DEDUCTIONS */}

                  <div className="salary-breakdown-row salary-total">

                    <span>Total Deductions</span>

                    <strong className="salary-red">

                      {formatCurrency(
                        selectedDeductions
                      )}

                    </strong>

                  </div>

                </div>

              </div>

              {/* =================================
                  NET SALARY
              ================================= */}

              <div className="salary-net-amount">

                <div>

                  <span>Net Salary</span>

                  <p>
                    Gross salary minus deductions
                  </p>

                </div>

                <h2>

                  {formatCurrency(
                    selectedSalary.net_salary
                  )}

                </h2>

              </div>

              {/* =================================
                  PAYMENT INFORMATION
              ================================= */}

              <div className="salary-payment-details">

                <h3>Payment Information</h3>

                <div className="salary-information-grid">

                  {/* PAYMENT STATUS */}

                  <div className="salary-info-item">

                    <span>Payment Status</span>

                    <strong
                      className={
                        selectedSalary.status ===
                        "PAID"
                          ? "salary-green"
                          : "salary-orange"
                      }
                    >

                      {selectedSalary.status ===
                      "PAID"
                        ? "Paid"
                        : "Pending Payment"}

                    </strong>

                  </div>

                  {/* PAYMENT DATE */}

                  <div className="salary-info-item">

                    <span>Payment Date</span>

                    <strong>

                      {formatDate(
                        selectedSalary.payment_date
                      )}

                    </strong>

                  </div>

                  {/* PAYMENT METHOD */}

                  <div className="salary-info-item">

                    <span>Payment Method</span>

                    <strong>

                      {formatPaymentMethod(
                        selectedSalary.payment_method
                      )}

                    </strong>

                  </div>

                  {/* PAYMENT REFERENCE */}

                  <div className="salary-info-item">

                    <span>
                      Payment Reference
                    </span>

                    <strong>

                      {selectedSalary.payment_reference ||
                        "-"}

                    </strong>

                  </div>

                </div>

              </div>

              {/* =================================
                  PENDING PAYMENT MESSAGE
              ================================= */}

              {selectedSalary.status ===
                "APPROVED" && (

                <div className="salary-pending-message">

                  <Clock size={18} />

                  <span>

                    Your salary has been approved.
                    Payment is currently pending.

                  </span>

                </div>

              )}

              {/* =================================
                  SALARY NOTES
              ================================= */}

              {selectedSalary.notes && (

                <div className="salary-notes">

                  <h3>Notes</h3>

                  <p>{selectedSalary.notes}</p>

                </div>

              )}

              {/* DOWNLOAD ERROR */}

              {downloadError && (

                <div
                  className="salary-error"
                  role="alert"
                >

                  {downloadError}

                </div>

              )}

              {/* DOWNLOAD SUCCESS */}

              {downloadSuccess && (

                <div
                  className="salary-success"
                  role="status"
                >

                  {downloadSuccess}

                </div>

              )}

              {/* =================================
                  POPUP ACTIONS
              ================================= */}

              <div className="salary-details-actions">

                {/* DOWNLOAD PAYSLIP */}

                <button
                  type="button"
                  className="salary-download-btn"
                  disabled={
                    downloadingId !== null
                  }
                  onClick={() =>
                    handleDownloadPayslip(
                      selectedSalary
                    )
                  }
                >

                  {downloadingId ===
                  selectedSalary.id ? (

                    <LoaderCircle
                      size={18}
                      className="salary-spinner"
                    />

                  ) : (

                    <Download size={18} />

                  )}

                  {downloadingId ===
                  selectedSalary.id
                    ? "Downloading..."
                    : "Download Payslip"}

                </button>

                {/* CLOSE BUTTON */}

                <button
                  className="salary-secondary-btn"
                  onClick={handleCloseDetails}
                >

                  Close

                </button>

              </div>

            </div>

          )}

        </dialog>

      </main>

    </div>
  );
}