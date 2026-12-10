
import { useEffect, useMemo, useState } from "react";

import {
  getAllLeaves,
  reviewLeave,
  cancelApprovedLeave,
  type Leave,
  type LeaveStatus,
} from "../../api/leaves";

import "./LeaveApprovals.css";

type StatusFilter = "ALL" | LeaveStatus;

const PAGE_SIZE = 10;

export default function LeaveApprovals() {
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");

  const [page, setPage] = useState(1);

  const [updatingId, setUpdatingId] =
    useState<number | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  /* =====================================
     LOAD LEAVE REQUESTS
  ===================================== */

  useEffect(() => {
    let cancelled = false;

    const loadLeaves = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await getAllLeaves();

        if (!cancelled) {
          setLeaves(result);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Leave API error:", err);
          setError("Failed to load leave requests.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadLeaves();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  /* =====================================
     SEARCH AND STATUS FILTER
  ===================================== */

  const filteredLeaves = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return leaves.filter((leave) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        leave.status === statusFilter;

      const matchesSearch =
        !keyword ||
        String(leave.employee_id).includes(keyword) ||
        leave.leave_type.toLowerCase().includes(keyword) ||
        String(leave.id).includes(keyword);

      return matchesStatus && matchesSearch;
    });
  }, [leaves, search, statusFilter]);

  /* =====================================
     CLIENT-SIDE PAGINATION
  ===================================== */

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLeaves.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedLeaves = filteredLeaves.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  /* =====================================
     APPROVE / REJECT LEAVE
  ===================================== */

  const handleReview = async (
    leave: Leave,
    status: "APPROVED" | "REJECTED"
  ) => {
    if (updatingId !== null) return;

    const action =
      status === "APPROVED" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} leave request #${leave.id}?`
    );

    if (!confirmed) return;

    const comment = window.prompt(
      "Enter review comment (optional):",
      ""
    );

    if (comment === null) return;

    setUpdatingId(leave.id);
    setError("");
    setSuccess("");

    try {
      await reviewLeave(leave.id, {
        status,
        review_comment: comment.trim(),
      });

      setSuccess(
        `Leave request #${leave.id} ${status.toLowerCase()} successfully.`
      );

      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      console.error("Leave review error:", err);

      setError(
        `Failed to ${action} leave request #${leave.id}.`
      );
    } finally {
      setUpdatingId(null);
    }
  };

  /* =====================================
     CANCEL APPROVED LEAVE
     ADMIN / HR ONLY
  ===================================== */

  const handleCancelApproved = async (leave: Leave) => {
    if (updatingId !== null) return;

    if (leave.status !== "APPROVED") {
      setError("Only approved leave can be cancelled.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel approved leave #${leave.id}?\n\n` +
      `Employee ID: ${leave.employee_id}\n` +
      `Leave Type: ${leave.leave_type}\n` +
      `Start Date: ${leave.start_date}\n` +
      `End Date: ${leave.end_date}\n\n` +
      "Approved leave days will be restored to the employee's leave balance."
    );

    if (!confirmed) return;

    setUpdatingId(leave.id);
    setError("");
    setSuccess("");

    try {
      await cancelApprovedLeave(leave.id);

      // Update the displayed status immediately
      setLeaves((previous) =>
        previous.map((item) =>
          item.id === leave.id
            ? { ...item, status: "CANCELLED" }
            : item
        )
      );

      setSuccess(
        `Approved leave #${leave.id} cancelled successfully. ` +
        "Leave balance restored."
      );

      // Reload latest leave records from backend
      setRefreshKey((previous) => previous + 1);
    } catch (err: unknown) {
      console.error(
        "Approved leave cancellation error:",
        err
      );

      let message =
        `Failed to cancel approved leave #${leave.id}.`;

      if (
        typeof err === "object" &&
        err !== null &&
        "response" in err
      ) {
        const response = (
          err as {
            response?: {
              data?: { detail?: string };
            };
          }
        ).response;

        if (typeof response?.data?.detail === "string") {
          message = response.data.detail;
        }
      }

      setError(message);
    } finally {
      setUpdatingId(null);
    }
  };

  /* =====================================
     PAGE UI
  ===================================== */

  return (
    <div className="leave-approvals-page">

      {/* PAGE HEADER */}
      <div className="leave-approvals-header">
        <h1>Leave Management</h1>
        <p>Review and manage employee leave requests</p>
      </div>

      <div className="leave-approvals-content">

        {/* SEARCH AND FILTER */}
        <div className="leave-approvals-toolbar">
          <input
            type="text"
            placeholder="Search by ID or leave type..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search leave requests"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(
                e.target.value as StatusFilter
              );
              setPage(1);
            }}
            aria-label="Filter leave requests"
          >
            <option value="ALL">All Requests</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {/* FEEDBACK MESSAGES */}
        {loading && <p>Loading leave requests...</p>}

        {error && (
          <p
            className="leave-approvals-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            className="leave-approvals-success"
            role="status"
          >
            {success}
          </p>
        )}

        {/* LEAVE REQUESTS TABLE */}
        {!loading && (
          <>
            <div className="leave-approvals-table-wrapper">
              <table className="leave-approvals-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Employee ID</th>
                    <th>Leave Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Days</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedLeaves.map((leave) => {
                    const days =
                      Math.round(
                        (
                          Date.parse(
                            `${leave.end_date}T00:00:00Z`
                          ) -
                          Date.parse(
                            `${leave.start_date}T00:00:00Z`
                          )
                        ) / 86400000
                      ) + 1;

                    return (
                      <tr key={leave.id}>
                        <td>{leave.id}</td>
                        <td>{leave.employee_id}</td>
                        <td>{leave.leave_type}</td>
                        <td>{leave.start_date}</td>
                        <td>{leave.end_date}</td>
                        <td>{days}</td>

                        {/* LEAVE STATUS */}
                        <td>
                          <span
                            className={`leave-status ${leave.status.toLowerCase()}`}
                          >
                            {leave.status}
                          </span>
                        </td>

                        {/* ACTION BUTTONS */}
                        <td>
                          {leave.status === "PENDING" ? (
                            <div className="leave-actions">

                              <button
                                type="button"
                                className="approve-leave-btn"
                                disabled={updatingId !== null}
                                onClick={() =>
                                  handleReview(
                                    leave,
                                    "APPROVED"
                                  )
                                }
                              >
                                {updatingId === leave.id
                                  ? "Updating..."
                                  : "Approve"}
                              </button>

                              <button
                                type="button"
                                className="reject-leave-btn"
                                disabled={updatingId !== null}
                                onClick={() =>
                                  handleReview(
                                    leave,
                                    "REJECTED"
                                  )
                                }
                              >
                                Reject
                              </button>

                            </div>
                          ) : leave.status === "APPROVED" ? (
                            <div className="leave-actions">

                              <button
                                type="button"
                                className="cancel-approved-leave-btn"
                                disabled={updatingId !== null}
                                onClick={() =>
                                  handleCancelApproved(leave)
                                }
                              >
                                {updatingId === leave.id
                                  ? "Cancelling..."
                                  : "Cancel Approval"}
                              </button>

                            </div>
                          ) : (
                            <span>Reviewed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {/* EMPTY TABLE */}
                  {paginatedLeaves.length === 0 && (
                    <tr>
                      <td colSpan={8}>
                        No leave requests found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="leave-approvals-pagination">

              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
              >
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
                {" | "}
                Total: {filteredLeaves.length}
              </span>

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
    </div>
  );
}
