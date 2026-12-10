
import { useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  CheckCircle2,
  X,
  Users,
  CalendarDays,
  CalendarCheck,
  CalendarClock,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Download,
  Trash2,
  AlertTriangle,
} from "lucide-react";

import {
  getAllLeaveBalances,
  deleteLeaveBalance,
  type LeaveBalance,
} from "../../api/leaveBalances";

import AddLeaveBalance from "./AddLeaveBalance";
import EditLeaveBalance from "./EditLeaveBalance";

import "./LeaveBalances.css";

const DEFAULT_PAGE_SIZE = 10;

type SortKey =
  | "id"
  | "employee_id"
  | "leave_type"
  | "year"
  | "annual_allowance"
  | "leaves_taken"
  | "remaining_balance";

type SortDirection = "asc" | "desc";

const sortableColumns: {
  key: SortKey;
  label: string;
}[] = [
  { key: "id", label: "Balance ID" },
  { key: "employee_id", label: "Employee ID" },
  { key: "leave_type", label: "Leave Type" },
  { key: "year", label: "Year" },
  { key: "annual_allowance", label: "Annual Allowance" },
  { key: "leaves_taken", label: "Leaves Taken" },
  { key: "remaining_balance", label: "Remaining Balance" },
];

export default function LeaveBalances() {
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [leaveType, setLeaveType] = useState("ALL");
  const [year, setYear] = useState("ALL");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDirection, setSortDirection] =
    useState<SortDirection>("asc");

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBalance, setEditingBalance] =
    useState<LeaveBalance | null>(null);

  // DELETE STATES
  const [deletingBalance, setDeletingBalance] =
    useState<LeaveBalance | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  /* =====================================
     AUTO HIDE SUCCESS MESSAGE
  ===================================== */

  useEffect(() => {
    if (!successMessage) return;

    const timer = setTimeout(() => {
      setSuccessMessage("");
    }, 5000);

    return () => clearTimeout(timer);
  }, [successMessage]);

  /* =====================================
     LOAD LEAVE BALANCES
  ===================================== */

  useEffect(() => {
    let cancelled = false;

    const loadBalances = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await getAllLeaveBalances();

        if (!cancelled) {
          setBalances(result);
        }
      } catch (err) {
        console.error("Leave balance API error:", err);

        if (!cancelled) {
          setError("Failed to load leave balances.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadBalances();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =====================================
     REFRESH BALANCES
  ===================================== */

  const refreshBalances = async () => {
    setRefreshing(true);
    setError("");

    try {
      const result = await getAllLeaveBalances();
      setBalances(result);
    } catch (err) {
      console.error("Failed to refresh balances:", err);
      setError("Failed to refresh leave balances.");
    } finally {
      setRefreshing(false);
    }
  };

  /* =====================================
     DELETE ERROR MESSAGE
  ===================================== */

  const getDeleteErrorMessage = (err: unknown): string => {
    if (
      typeof err === "object" &&
      err !== null &&
      "response" in err
    ) {
      const response = (
        err as {
          response?: {
            data?: {
              detail?: string;
            };
          };
        }
      ).response;

      if (typeof response?.data?.detail === "string") {
        return response.data.detail;
      }
    }

    return "Failed to delete leave balance. Please try again.";
  };

  /* =====================================
     OPEN DELETE CONFIRMATION
  ===================================== */

  const openDeleteConfirmation = (balance: LeaveBalance) => {
    setShowAddForm(false);
    setEditingBalance(null);
    setSuccessMessage("");
    setError("");
    setDeletingBalance(balance);
  };

  /* =====================================
     CONFIRM DELETE
  ===================================== */

  const handleDeleteBalance = async () => {
    if (!deletingBalance || isDeleting) return;

    const balanceId = deletingBalance.id;

    setIsDeleting(true);
    setError("");
    setSuccessMessage("");

    try {
      await deleteLeaveBalance(balanceId);

      // Remove deleted balance immediately.
      setBalances((previous) =>
        previous.filter((item) => item.id !== balanceId)
      );

      setDeletingBalance(null);

      setSuccessMessage(
        `Leave balance #${balanceId} deleted successfully.`
      );

      // Synchronize with backend.
      await refreshBalances();
    } catch (err) {
      console.error("Failed to delete leave balance:", err);
      setError(getDeleteErrorMessage(err));
      setDeletingBalance(null);
    } finally {
      setIsDeleting(false);
    }
  };

  /* =====================================
     FILTER OPTIONS
  ===================================== */

  const leaveTypes = useMemo(
    () =>
      [...new Set(balances.map((item) => item.leave_type))]
        .sort(),
    [balances]
  );

  const years = useMemo(
    () =>
      [...new Set(balances.map((item) => item.year))]
        .sort((a, b) => b - a),
    [balances]
  );

  /* =====================================
     SEARCH AND FILTER
  ===================================== */

  const filteredBalances = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return balances.filter((item) => {
      const matchesSearch =
        !keyword ||
        String(item.employee_id).includes(keyword) ||
        item.leave_type.toLowerCase().includes(keyword);

      const matchesType =
        leaveType === "ALL" ||
        item.leave_type === leaveType;

      const matchesYear =
        year === "ALL" ||
        String(item.year) === year;

      return matchesSearch && matchesType && matchesYear;
    });
  }, [balances, search, leaveType, year]);

  /* =====================================
     SUMMARY CARD CALCULATIONS
  ===================================== */

  const summary = useMemo(() => {
    return {
      totalRecords: filteredBalances.length,

      totalAllowance: filteredBalances.reduce(
        (sum, item) =>
          sum + Number(item.annual_allowance),
        0
      ),

      leavesTaken: filteredBalances.reduce(
        (sum, item) =>
          sum + Number(item.leaves_taken),
        0
      ),

      remainingLeaves: filteredBalances.reduce(
        (sum, item) =>
          sum + Number(item.remaining_balance),
        0
      ),
    };
  }, [filteredBalances]);

  /* =====================================
     SORT TABLE DATA
  ===================================== */

  const sortedBalances = useMemo(() => {
    return [...filteredBalances].sort((a, b) => {
      const valueA = a[sortKey];
      const valueB = b[sortKey];

      let comparison = 0;

      if (sortKey === "leave_type") {
        comparison = String(valueA).localeCompare(
          String(valueB)
        );
      } else {
        comparison = Number(valueA) - Number(valueB);
      }

      if (comparison === 0) {
        comparison = Number(a.id) - Number(b.id);
      }

      return sortDirection === "asc"
        ? comparison
        : -comparison;
    });
  }, [filteredBalances, sortKey, sortDirection]);

  /* =====================================
     HANDLE COLUMN SORTING
  ===================================== */

  const handleSort = (column: SortKey) => {
    if (sortKey === column) {
      setSortDirection((previous) =>
        previous === "asc" ? "desc" : "asc"
      );
    } else {
      setSortKey(column);
      setSortDirection("asc");
    }

    setPage(1);
  };

  /* =====================================
     EXPORT FILTERED AND SORTED DATA TO CSV
  ===================================== */

  const exportToCSV = () => {
    if (sortedBalances.length === 0) return;

    const headers = [
      "Balance ID",
      "Employee ID",
      "Leave Type",
      "Year",
      "Annual Allowance",
      "Leaves Taken",
      "Remaining Balance",
    ];

    const escapeCSV = (value: string | number) => {
      const text = String(value ?? "");

      // Prevent spreadsheet formula injection.
      const safeText = /^[\s]*[=+\-@\t\r]/.test(text)
        ? "'" + text
        : text;

      return '"' + safeText.replace(/"/g, '""') + '"';
    };

    const rows = sortedBalances.map((item) => [
      item.id,
      item.employee_id,
      item.leave_type,
      item.year,
      item.annual_allowance,
      item.leaves_taken,
      item.remaining_balance,
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        row.map(escapeCSV).join(",")
      ),
    ].join("\r\n");

    const blob = new Blob(
      ["\uFEFF", csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const today = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `Leave_Balances_${today}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* =====================================
     PAGINATION WITH DYNAMIC PAGE SIZE
  ===================================== */

  const totalPages = Math.max(
    1,
    Math.ceil(sortedBalances.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedBalances = sortedBalances.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  /* =====================================
     CLEAR FILTERS
  ===================================== */

  const clearFilters = () => {
    setSearch("");
    setLeaveType("ALL");
    setYear("ALL");
    setPage(1);
  };

  const hasActiveFilters =
    search !== "" ||
    leaveType !== "ALL" ||
    year !== "ALL";

  /* =====================================
     PAGE UI
  ===================================== */

  return (
    <div className="leave-balances-page">

      {/* PAGE HEADER */}
      <div className="leave-balances-header">
        <div>
          <h1>Leave Balance Management</h1>
          <p>
            View employee leave allowances and remaining balances
          </p>
        </div>

        {/* ADD BUTTON */}
        <button
          type="button"
          className="add-leave-balance-btn"
          onClick={() => {
            setEditingBalance(null);
            setSuccessMessage("");
            setShowAddForm(true);
          }}
        >
          + Add Leave Balance
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div className="leave-balances-content">

        {/* ADD FORM */}
        {showAddForm && (
          <AddLeaveBalance
            onSuccess={() => {
              setShowAddForm(false);
              setSuccessMessage(
                "Leave balance added successfully."
              );
              void refreshBalances();
            }}
            onCancel={() => setShowAddForm(false)}
          />
        )}

        {/* EDIT FORM */}
        {editingBalance && (
          <EditLeaveBalance
            key={editingBalance.id}
            balance={editingBalance}
            onSuccess={() => {
              setEditingBalance(null);
              setSuccessMessage(
                "Leave balance updated successfully."
              );
              void refreshBalances();
            }}
            onCancel={() => setEditingBalance(null)}
          />
        )}

        {/* SUCCESS MESSAGE */}
        {successMessage && (
          <div
            className="leave-balances-success"
            role="status"
          >
            <div className="leave-balances-success-text">
              <CheckCircle2
                size={20}
                aria-hidden="true"
              />
              <span>{successMessage}</span>
            </div>

            <button
              type="button"
              onClick={() => setSuccessMessage("")}
              aria-label="Dismiss success message"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* SEARCH AND FILTER TOOLBAR */}
        <div className="leave-balances-toolbar">

          {/* SEARCH */}
          <input
            type="text"
            placeholder="Search by employee ID or leave type..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          {/* LEAVE TYPE FILTER */}
          <select
            value={leaveType}
            onChange={(e) => {
              setLeaveType(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Leave Types</option>

            {leaveTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          {/* YEAR FILTER */}
          <select
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All Years</option>

            {years.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {/* CLEAR FILTERS */}
          <button
            type="button"
            className="clear-leave-filters-btn"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
          >
            Clear Filters
          </button>

          {/* REFRESH */}
          <button
            type="button"
            className="refresh-leave-balances-btn"
            onClick={() => void refreshBalances()}
            disabled={refreshing || loading || isDeleting}
            aria-label="Refresh leave balances"
          >
            <RefreshCw
              size={17}
              className={
                refreshing ? "refresh-icon-spinning" : ""
              }
              aria-hidden="true"
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          {/* EXPORT CSV */}
          <button
            type="button"
            className="export-leave-balances-btn"
            onClick={exportToCSV}
            disabled={
              loading ||
              refreshing ||
              Boolean(error) ||
              sortedBalances.length === 0
            }
            aria-label="Export leave balances to CSV"
          >
            <Download size={17} aria-hidden="true" />
            Export CSV
          </button>
        </div>

        {/* LOADING */}
        {loading && (
          <p>Loading leave balances...</p>
        )}

        {/* ERROR */}
        {error && (
          <p
            className="leave-balances-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* SUMMARY CARDS AND TABLE */}
        {!loading && (
          <>
            {/* SUMMARY CARDS */}
            <div className="leave-balance-summary">

              {/* TOTAL RECORDS */}
              <div className="leave-summary-card">
                <div className="leave-summary-card-header">
                  <p>Total Records</p>
                  <Users
                    size={22}
                    className="summary-icon-blue"
                  />
                </div>
                <h2>{summary.totalRecords}</h2>
              </div>

              {/* TOTAL ALLOWANCE */}
              <div className="leave-summary-card">
                <div className="leave-summary-card-header">
                  <p>Total Allowance</p>
                  <CalendarDays
                    size={22}
                    className="summary-icon-purple"
                  />
                </div>
                <h2>{summary.totalAllowance}</h2>
              </div>

              {/* LEAVES TAKEN */}
              <div className="leave-summary-card">
                <div className="leave-summary-card-header">
                  <p>Leaves Taken</p>
                  <CalendarCheck
                    size={22}
                    className="summary-icon-orange"
                  />
                </div>
                <h2>{summary.leavesTaken}</h2>
              </div>

              {/* REMAINING LEAVES */}
              <div className="leave-summary-card">
                <div className="leave-summary-card-header">
                  <p>Remaining Leaves</p>
                  <CalendarClock
                    size={22}
                    className="summary-icon-green"
                  />
                </div>
                <h2>{summary.remainingLeaves}</h2>
              </div>

            </div>

            {/* BALANCE TABLE */}
            <div className="leave-balances-table-wrapper">
              <table className="leave-balances-table">

                <thead>
                  <tr>
                    {sortableColumns.map((column) => (
                      <th
                        key={column.key}
                        aria-sort={
                          sortKey === column.key
                            ? sortDirection === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                      >
                        <button
                          type="button"
                          className="leave-balance-sort-btn"
                          onClick={() =>
                            handleSort(column.key)
                          }
                        >
                          <span>{column.label}</span>

                          {sortKey === column.key ? (
                            sortDirection === "asc" ? (
                              <ArrowUp size={15} />
                            ) : (
                              <ArrowDown size={15} />
                            )
                          ) : (
                            <ArrowUpDown size={15} />
                          )}
                        </button>
                      </th>
                    ))}

                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedBalances.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.employee_id}</td>
                      <td>{item.leave_type}</td>
                      <td>{item.year}</td>
                      <td>{item.annual_allowance}</td>
                      <td>{item.leaves_taken}</td>

                      {/* REMAINING BALANCE */}
                      <td>
                        <span
                          className={
                            Number(item.remaining_balance) === 0
                              ? "balance-empty"
                              : "balance-available"
                          }
                        >
                          {item.remaining_balance}
                        </span>
                      </td>

                      {/* ACTION BUTTONS */}
                      <td>
                        <div className="leave-balance-actions">

                          {/* EDIT BUTTON */}
                          <button
                            type="button"
                            className="edit-leave-balance-btn"
                            disabled={isDeleting}
                            onClick={() => {
                              setShowAddForm(false);
                              setSuccessMessage("");
                              setEditingBalance(item);
                            }}
                          >
                            Edit
                          </button>

                          {/* DELETE BUTTON */}
                          <button
                            type="button"
                            className="delete-leave-balance-btn"
                            disabled={isDeleting}
                            onClick={() =>
                              openDeleteConfirmation(item)
                            }
                            aria-label={
                              `Delete leave balance ${item.id}`
                            }
                          >
                            <Trash2
                              size={15}
                              aria-hidden="true"
                            />
                            Delete
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* EMPTY STATE */}
                  {paginatedBalances.length === 0 && (
                    <tr>
                      <td colSpan={8}>
                        No leave balances found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="leave-balances-pagination">

              {/* PAGE SIZE SELECTOR */}
              <div className="leave-balances-page-size">
                <label htmlFor="leave-page-size">
                  Show
                </label>

                <select
                  id="leave-page-size"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>

                <span>entries</span>
              </div>

              {/* PREVIOUS */}
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
              >
                Previous
              </button>

              {/* PAGE INFORMATION */}
              <span>
                Page {currentPage} of {totalPages} | Total:{" "}
                {filteredBalances.length}
              </span>

              {/* NEXT */}
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
              >
                Next
              </button>

            </div>
          </>
        )}
      </div>

      {/* =====================================
          DELETE CONFIRMATION DIALOG
      ===================================== */}

      {deletingBalance && (
        <div
          className="leave-delete-overlay"
          role="presentation"
        >
          <div
            className="leave-delete-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="leave-delete-title"
            aria-describedby="leave-delete-description"
          >
            <div className="leave-delete-icon">
              <AlertTriangle
                size={28}
                aria-hidden="true"
              />
            </div>

            <h2 id="leave-delete-title">
              Delete Leave Balance?
            </h2>

            <p id="leave-delete-description">
              Are you sure you want to delete this
              leave balance?
            </p>

            <div className="leave-delete-details">
              <p>
                <strong>Balance ID:</strong>{" "}
                {deletingBalance.id}
              </p>

              <p>
                <strong>Employee ID:</strong>{" "}
                {deletingBalance.employee_id}
              </p>

              <p>
                <strong>Leave Type:</strong>{" "}
                {deletingBalance.leave_type}
              </p>

              <p>
                <strong>Year:</strong>{" "}
                {deletingBalance.year}
              </p>
            </div>

            <p className="leave-delete-warning">
              This action cannot be undone.
              Balances with existing leave history
              cannot be deleted.
            </p>

            <div className="leave-delete-dialog-actions">

              {/* CANCEL */}
              <button
                type="button"
                className="leave-delete-cancel-btn"
                disabled={isDeleting}
                onClick={() =>
                  setDeletingBalance(null)
                }
              >
                Cancel
              </button>

              {/* CONFIRM DELETE */}
              <button
                type="button"
                className="leave-delete-confirm-btn"
                disabled={isDeleting}
                onClick={() =>
                  void handleDeleteBalance()
                }
              >
                {isDeleting ? (
                  <>
                    <RefreshCw
                      size={16}
                      className="refresh-icon-spinning"
                      aria-hidden="true"
                    />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2
                      size={16}
                      aria-hidden="true"
                    />
                    Delete Balance
                  </>
                )}
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
