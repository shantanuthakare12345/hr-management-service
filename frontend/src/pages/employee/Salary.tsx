import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

import {
  Wallet,
  IndianRupee,
  CheckCircle,
  Clock,
  Eye,
  RefreshCw,
  X,
  CalendarDays,
  Receipt,
  ArrowLeft,
  Download,
  LoaderCircle,
} from "lucide-react";

import {
  getMyPayrolls,
  downloadPayslip,
  type Payroll,
} from "../../api/payroll";

import "./Salary.css";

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
   EMPLOYEE SALARY COMPONENT
===================================== */

export default function Salary() {

  const navigate = useNavigate();

  // STATE MANAGEMENT

  const [records, setRecords] =
    useState<Payroll[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [selectedSalary, setSelectedSalary] =
    useState<Payroll | null>(null);

  // PAYSLIP DOWNLOAD STATE - NEW

  const [downloadingId, setDownloadingId] =
    useState<number | null>(null);

  const [downloadError, setDownloadError] =
    useState("");

  const [downloadSuccess, setDownloadSuccess] =
    useState("");

  const downloadLock = useRef(false);

  // FILTERS

  const [monthFilter, setMonthFilter] =
    useState("all");

  const [yearFilter, setYearFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("all");

  /* =====================================
     FORMAT CURRENCY
  ===================================== */

  const formatCurrency = (
    value: number | string
  ) => {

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

  const formatDate = (
    value: string | null
  ) => {

    if (!value) return "-";

    const parts = value.slice(0, 10).split("-");

    if (parts.length !== 3) {
      return value;
    }

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  /* =====================================
     FORMAT PAYMENT METHOD
  ===================================== */

  const formatPaymentMethod = (
    method: string | null
  ) => {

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
     ERROR HANDLING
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
      : "Unable to load salary records. Please try again.";
  };

  /* =====================================
     LOAD EMPLOYEE SALARY RECORDS
  ===================================== */

  const loadSalaryRecords = async () => {

    setLoading(true);
    setError("");

    try {

      const response =
        await getMyPayrolls();

      // ONLY APPROVED AND PAID RECORDS

      const visibleRecords = response.filter(
        (record) =>
          record.status === "APPROVED" ||
          record.status === "PAID"
      );

      // SORT BY LATEST MONTH

      visibleRecords.sort((a, b) => {

        if (a.payroll_year !== b.payroll_year) {
          return b.payroll_year - a.payroll_year;
        }

        return b.payroll_month - a.payroll_month;
      });

      setRecords(visibleRecords);

    } catch (err) {

      setRecords([]);
      setSelectedSalary(null);
      setError(getErrorMessage(err));

    } finally {

      setLoading(false);

    }
  };

  /* =====================================
     LOAD DATA ON PAGE OPEN
  ===================================== */

  useEffect(() => {

    void loadSalaryRecords();

  }, []);

  /* =====================================
     DOWNLOAD PAYSLIP PDF - NEW
  ===================================== */

  const handleDownloadPayslip = async (
    record: Payroll
  ) => {

    // PREVENT DUPLICATE DOWNLOAD REQUESTS

    if (downloadLock.current) {
      return;
    }

    setDownloadError("");
    setDownloadSuccess("");

    // VALIDATE PAYROLL STATUS

    if (
      record.status !== "APPROVED" &&
      record.status !== "PAID"
    ) {

      setDownloadError(
        "Payslips are available only for approved or paid payrolls."
      );

      return;
    }

    downloadLock.current = true;

    setDownloadingId(record.id);

    try {

      // CALL PDF DOWNLOAD API

      await downloadPayslip(
        record.id,
        record.employee_id,
        record.payroll_month,
        record.payroll_year
      );

      // SUCCESS MESSAGE

      setDownloadSuccess(
        `Payslip download started for ${
          months[record.payroll_month - 1]
        } ${record.payroll_year}.`
      );

    } catch (err: unknown) {

      setDownloadError(
        err instanceof Error
          ? err.message
          : "Unable to download payslip. Please try again."
      );

    } finally {

      downloadLock.current = false;

      setDownloadingId(null);

    }
  };

  /* =====================================
     SALARY SUMMARY
  ===================================== */

  const latestSalary =
    records.length > 0
      ? Number(records[0].net_salary)
      : 0;

  const paidRecords = records.filter(
    (record) => record.status === "PAID"
  );

  const approvedRecords = records.filter(
    (record) => record.status === "APPROVED"
  );

  const totalSalaryReceived =
    paidRecords.reduce(
      (total, record) =>
        total + Number(record.net_salary),
      0
    );

  const pendingSalary =
    approvedRecords.reduce(
      (total, record) =>
        total + Number(record.net_salary),
      0
    );

  const paidPayrollCount =
    paidRecords.length;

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
        record.payroll_month === Number(monthFilter);

      const matchesYear =
        yearFilter === "all" ||
        record.payroll_year === Number(yearFilter);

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
     RESET FILTERS
  ===================================== */

  const handleReset = () => {

    setMonthFilter("all");
    setYearFilter("all");
    setStatusFilter("all");

  };

  /* =====================================
     VIEW SALARY DETAILS
  ===================================== */

  const handleViewDetails = (
    record: Payroll
  ) => {

    setSelectedSalary(record);

  };

  /* =====================================
     CLOSE SALARY DETAILS
  ===================================== */

  const handleCloseDetails = () => {

    setSelectedSalary(null);

  };

  /* =====================================
     BACK TO DASHBOARD
  ===================================== */

  const handleBackToDashboard = () => {

    navigate("/employee/dashboard");

  };

  /* =====================================
     SELECTED SALARY DEDUCTIONS
  ===================================== */

  const selectedDeductions =
    selectedSalary
      ? Number(
          selectedSalary.attendance_deduction
        ) +
        Number(
          selectedSalary.other_deductions
        )
      : 0;

  /* =====================================
     PAGE UI
  ===================================== */

  return (

    <div className="salary-page">

      {/* PAGE HEADER */}

      <div className="salary-header">

        <div>

          <h1>My Salary</h1>

          <p>
            View your monthly salary and payment history
          </p>

        </div>

        <div className="salary-header-actions">

          {/* BACK TO DASHBOARD */}

          <button
            type="button"
            className="salary-secondary-btn"
            onClick={handleBackToDashboard}
          >

            <ArrowLeft size={18} />

            Back to Dashboard

          </button>

          {/* REFRESH BUTTON */}

          <button
            type="button"
            className="salary-primary-btn"
            disabled={
              loading || downloadingId !== null
            }
            onClick={() => {

              setSelectedSalary(null);
              setDownloadError("");
              setDownloadSuccess("");

              void loadSalaryRecords();

            }}
          >

            <RefreshCw size={18} />

            {loading ? "Loading..." : "Refresh"}

          </button>

        </div>

      </div>

      {/* SALARY API ERROR */}

      {error && (

        <div
          className="salary-error"
          role="alert"
        >

          {error}

        </div>

      )}

      {/* DOWNLOAD ERROR MESSAGE - NEW */}

      {downloadError && (

        <div
          className="salary-error salary-download-message"
          role="alert"
        >

          <span>{downloadError}</span>

          <button
            type="button"
            className="salary-message-close"
            aria-label="Dismiss download error"
            onClick={() => setDownloadError("")}
          >

            <X size={18} />

          </button>

        </div>

      )}

      {/* DOWNLOAD SUCCESS MESSAGE - NEW */}

      {downloadSuccess && (

        <div
          className="salary-success salary-download-message"
          role="status"
        >

          <CheckCircle size={20} />

          <span>{downloadSuccess}</span>

          <button
            type="button"
            className="salary-message-close"
            aria-label="Dismiss download message"
            onClick={() => setDownloadSuccess("")}
          >

            <X size={18} />

          </button>

        </div>

      )}

      {/* LOADING STATE */}

      {loading ? (

        <div className="salary-content">

          <p>Loading salary records...</p>

        </div>

      ) : !error && (

        <>

          {/* SALARY SUMMARY CARDS */}

          <div className="salary-summary">

            {/* LATEST SALARY */}

            <div className="salary-card latest">

              <div className="salary-card-header">

                <span>Latest Net Salary</span>

                <Wallet size={22} />

              </div>

              <h2>
                {formatCurrency(latestSalary)}
              </h2>

              <p>

                {records.length > 0
                  ? `${months[
                      records[0].payroll_month - 1
                    ]} ${records[0].payroll_year}`
                  : "No salary records"}

              </p>

            </div>

            {/* TOTAL SALARY RECEIVED */}

            <div className="salary-card received">

              <div className="salary-card-header">

                <span>Total Salary Received</span>

                <IndianRupee size={22} />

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

                <Clock size={22} />

              </div>

              <h2>
                {formatCurrency(pendingSalary)}
              </h2>

              <p>Approved but not yet paid</p>

            </div>

            {/* PAID PAYROLL COUNT */}

            <div className="salary-card paid">

              <div className="salary-card-header">

                <span>Paid Payrolls</span>

                <CheckCircle size={22} />

              </div>

              <h2>{paidPayrollCount}</h2>

              <p>Completed salary payments</p>

            </div>

          </div>

          {/* =====================================
              SALARY DETAILS PANEL
          ====================================== */}

          {selectedSalary && (

            <div className="salary-details-card">

              <div className="salary-details-header">

                <h2>

                  <Receipt size={22} />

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

              {/* SALARY PERIOD */}

              <div className="salary-period">

                <CalendarDays size={22} />

                <h3>

                  {months[
                    selectedSalary.payroll_month - 1
                  ]}{" "}

                  {selectedSalary.payroll_year}

                </h3>

                <span
                  className={`salary-status ${
                    selectedSalary.status.toLowerCase()
                  }`}
                >

                  {selectedSalary.status}

                </span>

              </div>

              {/* EARNINGS AND DEDUCTIONS */}

              <div className="salary-breakdown-grid">

                {/* EARNINGS */}

                <div className="salary-breakdown">

                  <h3>Earnings</h3>

                  <div className="salary-breakdown-row">

                    <span>Basic Salary</span>

                    <strong>

                      {formatCurrency(
                        selectedSalary.basic_salary
                      )}

                    </strong>

                  </div>

                  <div className="salary-breakdown-row">

                    <span>Allowances</span>

                    <strong>

                      {formatCurrency(
                        selectedSalary.allowances
                      )}

                    </strong>

                  </div>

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

                  <div className="salary-breakdown-row">

                    <span>Attendance Deduction</span>

                    <strong className="salary-red">

                      {formatCurrency(
                        selectedSalary.attendance_deduction
                      )}

                    </strong>

                  </div>

                  <div className="salary-breakdown-row">

                    <span>Other Deductions</span>

                    <strong className="salary-red">

                      {formatCurrency(
                        selectedSalary.other_deductions
                      )}

                    </strong>

                  </div>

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

              {/* NET SALARY */}

              <div className="salary-net-amount">

                <div>

                  <span>Net Salary</span>

                  <p>Gross salary minus deductions</p>

                </div>

                <h2>

                  {formatCurrency(
                    selectedSalary.net_salary
                  )}

                </h2>

              </div>

              {/* PAYMENT DETAILS */}

              <div className="salary-payment-details">

                <h3>Payment Information</h3>

                <div className="salary-information-grid">

                  <div className="salary-info-item">

                    <span>Payment Status</span>

                    <strong
                      className={
                        selectedSalary.status === "PAID"
                          ? "salary-green"
                          : "salary-orange"
                      }
                    >

                      {selectedSalary.status === "PAID"
                        ? "Paid"
                        : "Pending Payment"}

                    </strong>

                  </div>

                  <div className="salary-info-item">

                    <span>Payment Date</span>

                    <strong>

                      {formatDate(
                        selectedSalary.payment_date
                      )}

                    </strong>

                  </div>

                  <div className="salary-info-item">

                    <span>Payment Method</span>

                    <strong>

                      {formatPaymentMethod(
                        selectedSalary.payment_method
                      )}

                    </strong>

                  </div>

                  <div className="salary-info-item">

                    <span>Payment Reference</span>

                    <strong>

                      {selectedSalary.payment_reference ||
                        "-"}

                    </strong>

                  </div>

                </div>

              </div>

              {/* PENDING PAYMENT MESSAGE */}

              {selectedSalary.status === "APPROVED" && (

                <div className="salary-pending-message">

                  <Clock size={18} />

                  <span>

                    Your salary has been approved.
                    Payment is currently pending.

                  </span>

                </div>

              )}

              {/* SALARY NOTES */}

              {selectedSalary.notes && (

                <div className="salary-notes">

                  <h3>Notes</h3>

                  <p>{selectedSalary.notes}</p>

                </div>

              )}

              {/* DETAILS ACTIONS - UPDATED */}

              <div className="salary-details-actions">

                {/* DOWNLOAD PAYSLIP BUTTON - NEW */}

                <button
                  type="button"
                  className="salary-download-btn"
                  disabled={downloadingId !== null}
                  onClick={() => {

                    void handleDownloadPayslip(
                      selectedSalary
                    );

                  }}
                >

                  {downloadingId === selectedSalary.id ? (

                    <LoaderCircle
                      size={18}
                      className="salary-spinner"
                    />

                  ) : (

                    <Download size={18} />

                  )}

                  {downloadingId === selectedSalary.id
                    ? "Downloading..."
                    : "Download Payslip"}

                </button>

                {/* CLOSE DETAILS */}

                <button
                  className="salary-secondary-btn"
                  onClick={handleCloseDetails}
                >

                  Close

                </button>

              </div>

            </div>

          )}

          {/* =====================================
              SALARY HISTORY TABLE
          ====================================== */}

          <div className="salary-content">

            <div className="salary-content-header">

              <h2>Salary History</h2>

              <span>

                {filteredRecords.length} Records

              </span>

            </div>

            {/* FILTERS */}

            <div className="salary-toolbar">

              {/* MONTH FILTER */}

              <select
                aria-label="Filter salary by month"
                value={monthFilter}
                onChange={(e) =>
                  setMonthFilter(e.target.value)
                }
              >

                <option value="all">

                  All Months

                </option>

                {months.map((month, index) => (

                  <option
                    key={month}
                    value={index + 1}
                  >

                    {month}

                  </option>

                ))}

              </select>

              {/* YEAR FILTER */}

              <select
                aria-label="Filter salary by year"
                value={yearFilter}
                onChange={(e) =>
                  setYearFilter(e.target.value)
                }
              >

                <option value="all">

                  All Years

                </option>

                {availableYears.map((year) => (

                  <option
                    key={year}
                    value={year}
                  >

                    {year}

                  </option>

                ))}

              </select>

              {/* STATUS FILTER */}

              <select
                aria-label="Filter salary by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value)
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

              {/* RESET FILTERS */}

              <button
                className="salary-secondary-btn"
                onClick={handleReset}
              >

                Reset

              </button>

            </div>

            {/* SALARY TABLE */}

            <div className="salary-table-wrapper">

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

                  {filteredRecords.map((record) => {

                    const totalDeductions =
                      Number(
                        record.attendance_deduction
                      ) +
                      Number(
                        record.other_deductions
                      );

                    return (

                      <tr key={record.id}>

                        <td>

                          {months[
                            record.payroll_month - 1
                          ]}{" "}

                          {record.payroll_year}

                        </td>

                        <td>

                          {formatCurrency(
                            record.basic_salary
                          )}

                        </td>

                        <td>

                          {formatCurrency(
                            record.allowances
                          )}

                        </td>

                        <td>

                          {formatCurrency(
                            record.gross_salary
                          )}

                        </td>

                        <td className="salary-red">

                          {formatCurrency(
                            totalDeductions
                          )}

                        </td>

                        <td className="salary-green">

                          {formatCurrency(
                            record.net_salary
                          )}

                        </td>

                        <td>

                          <span
                            className={`salary-status ${
                              record.status.toLowerCase()
                            }`}
                          >

                            {record.status}

                          </span>

                        </td>

                        <td>

                          {formatDate(
                            record.payment_date
                          )}

                        </td>

                        {/* ACTIONS - UPDATED */}

                        <td>

                          <div className="salary-row-actions">

                            {/* VIEW DETAILS */}

                            <button
                              type="button"
                              className="salary-view-btn"
                              onClick={() =>
                                handleViewDetails(record)
                              }
                            >

                              <Eye size={16} />

                              View Details

                            </button>

                            {/* DOWNLOAD PDF - NEW */}

                            <button
                              type="button"
                              className="salary-download-btn"
                              disabled={
                                downloadingId !== null
                              }
                              aria-label={`Download payslip for ${
                                months[record.payroll_month - 1]
                              } ${record.payroll_year}`}
                              onClick={() => {

                                void handleDownloadPayslip(
                                  record
                                );

                              }}
                            >

                              {downloadingId === record.id ? (

                                <LoaderCircle
                                  size={16}
                                  className="salary-spinner"
                                />

                              ) : (

                                <Download size={16} />

                              )}

                              {downloadingId === record.id
                                ? "Downloading..."
                                : "Download PDF"}

                            </button>

                          </div>

                        </td>

                      </tr>

                    );

                  })}

                  {/* EMPTY RECORDS */}

                  {filteredRecords.length === 0 && (

                    <tr>

                      <td
                        colSpan={9}
                        className="salary-empty"
                      >

                        <Wallet size={36} />

                        <h3>No salary records found</h3>

                        <p>

                          No approved or paid salary records
                          match the selected filters.

                        </p>

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </div>

        </>

      )}

    </div>

  );

}