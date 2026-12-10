import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Plus,
  Pencil,
  CheckCircle,
  RefreshCw,
  Settings,
} from "lucide-react";

import {
  getAttendancePolicies,
  createAttendancePolicy,
  updateAttendancePolicy,
  type AttendancePolicy,
} from "../../api/attendancePolicies";

import "./AttendancePolicies.css";

const defaultForm = {
  full_day_hours: "8",
  half_day_hours: "4",
  check_in_deadline: "09:00:00",
  grace_period_minutes: "15",
};

export default function AttendancePolicies() {

  // STATE MANAGEMENT
  const [policies, setPolicies] = useState<AttendancePolicy[]>([]);
  const [formData, setFormData] = useState(defaultForm);

  const [editingId, setEditingId] = useState<number | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // FIND ACTIVE POLICY
  const activePolicy = policies.find(
    (policy) => policy.is_active
  );

  // GET API ERROR MESSAGE
  const getErrorMessage = (err: unknown) => {
    const apiError = err as {
      response?: {
        data?: {
          detail?: string;
        };
      };
    };

    const detail = apiError.response?.data?.detail;

    return typeof detail === "string"
      ? detail
      : "Something went wrong. Please try again.";
  };

  // LOAD ALL POLICIES
  const loadPolicies = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getAttendancePolicies();

      setPolicies(response);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPolicies();
  }, []);

  // OPEN CREATE FORM
  const handleCreate = () => {
    setEditingId(null);
    setFormData(defaultForm);
    setShowForm(true);
    setError("");
    setMessage("");
  };

  // OPEN EDIT FORM
  const handleEdit = (policy: AttendancePolicy) => {
    setEditingId(policy.id);

    setFormData({
      full_day_hours: String(policy.full_day_hours),

      half_day_hours: String(policy.half_day_hours),

      check_in_deadline: policy.check_in_deadline,

      grace_period_minutes: String(
        policy.grace_period_minutes
      ),
    });

    setShowForm(true);
    setError("");
    setMessage("");
  };

  // CANCEL FORM
  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(defaultForm);
    setError("");
  };

  // SAVE ATTENDANCE POLICY
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setMessage("");

    const fullDayHours = Number(formData.full_day_hours);
    const halfDayHours = Number(formData.half_day_hours);
    const gracePeriod = Number(formData.grace_period_minutes);

    // VALIDATE WORKING HOURS
    if (
      !Number.isFinite(fullDayHours) ||
      !Number.isFinite(halfDayHours) ||
      fullDayHours <= 0 ||
      halfDayHours <= 0
    ) {
      setError("Working hours must be greater than zero.");
      return;
    }

    if (halfDayHours > fullDayHours) {
      setError(
        "Half-day hours cannot exceed full-day hours."
      );
      return;
    }

    if (fullDayHours > 24) {
      setError("Full-day hours cannot exceed 24 hours.");
      return;
    }

    if (
      !Number.isInteger(gracePeriod) ||
      gracePeriod < 0
    ) {
      setError("Enter a valid grace period.");
      return;
    }

    const policyData = {
      full_day_hours: fullDayHours,
      half_day_hours: halfDayHours,

      check_in_deadline:
        formData.check_in_deadline.length === 5
          ? `${formData.check_in_deadline}:00`
          : formData.check_in_deadline,

      grace_period_minutes: gracePeriod,
    };

    if (
      editingId === null &&
      activePolicy &&
      !window.confirm(
        "Creating a new policy will deactivate the current active policy. Continue?"
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      if (editingId !== null) {
        await updateAttendancePolicy(
          editingId,
          policyData
        );

        setMessage("Attendance policy updated successfully.");
      } else {
        await createAttendancePolicy(policyData);

        setMessage("Attendance policy created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setFormData(defaultForm);

      await loadPolicies();

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ACTIVATE AN EXISTING POLICY
  const handleActivate = async (policyId: number) => {

    const confirmed = window.confirm(
      "Activate this policy? The current active policy will be deactivated."
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await updateAttendancePolicy(policyId, {
        is_active: true,
      });

      setMessage("Attendance policy activated successfully.");

      await loadPolicies();

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // FORMAT CHECK-IN DEADLINE
  const formatTime = (value: string) => {
    const [hours, minutes] = value.split(":");

    const hour = Number(hours);
    const period = hour >= 12 ? "PM" : "AM";

    return `${hour % 12 || 12}:${minutes} ${period}`;
  };

  return (
    <div className="policy-page">

      {/* PAGE HEADER */}
      <div className="policy-header">
        <div>
          <h1>Attendance Policy Management</h1>

          <p>
            Configure company attendance rules and working hours
          </p>
        </div>

        <button
          className="policy-primary-btn"
          onClick={handleCreate}
          disabled={saving || showForm}
        >
          <Plus size={18} />
          Create Policy
        </button>
      </div>

      {/* SUCCESS MESSAGE */}
      {message && (
        <div className="policy-success">
          {message}
        </div>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="policy-error">
          {error}
        </div>
      )}

      {/* ACTIVE ATTENDANCE POLICY */}
      <div className="policy-active-card">

        <div className="policy-section-header">
          <h2>
            <Settings size={22} />
            Active Attendance Policy
          </h2>

          {activePolicy && (
            <span className="policy-status active">
              Active
            </span>
          )}
        </div>

        {loading ? (
          <p>Loading active policy...</p>
        ) : activePolicy ? (

          <div className="policy-summary">

            <div className="policy-stat">
              <span>Full Day Working Hours</span>
              <h3>
                {activePolicy.full_day_hours} hrs
              </h3>
            </div>

            <div className="policy-stat">
              <span>Half Day Working Hours</span>
              <h3>
                {activePolicy.half_day_hours} hrs
              </h3>
            </div>

            <div className="policy-stat">
              <span>Check-In Deadline</span>
              <h3>
                {formatTime(
                  activePolicy.check_in_deadline
                )}
              </h3>
            </div>

            <div className="policy-stat">
              <span>Grace Period</span>
              <h3>
                {activePolicy.grace_period_minutes} mins
              </h3>
            </div>

          </div>

        ) : (
          <p>No active attendance policy found.</p>
        )}

      </div>

      {/* CREATE AND EDIT POLICY FORM */}
      {showForm && (
        <div className="policy-form-card">

          <h2>
            {editingId !== null
              ? "Edit Attendance Policy"
              : "Create Attendance Policy"}
          </h2>

          <form onSubmit={handleSubmit}>

            <div className="policy-form-grid">

              <div className="policy-form-group">
                <label htmlFor="fullDayHours">
                  Full Day Working Hours
                </label>

                <input
                  id="fullDayHours"
                  type="number"
                  min="0.1"
                  max="24"
                  step="0.1"
                  required
                  value={formData.full_day_hours}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      full_day_hours: e.target.value,
                    })
                  }
                />
              </div>

              <div className="policy-form-group">
                <label htmlFor="halfDayHours">
                  Half Day Working Hours
                </label>

                <input
                  id="halfDayHours"
                  type="number"
                  min="0.1"
                  max="24"
                  step="0.1"
                  required
                  value={formData.half_day_hours}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      half_day_hours: e.target.value,
                    })
                  }
                />
              </div>

              <div className="policy-form-group">
                <label htmlFor="checkInDeadline">
                  Check-In Deadline
                </label>

                <input
                  id="checkInDeadline"
                  type="time"
                  step="1"
                  required
                  value={formData.check_in_deadline}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      check_in_deadline: e.target.value,
                    })
                  }
                />
              </div>

              <div className="policy-form-group">
                <label htmlFor="gracePeriod">
                  Grace Period (Minutes)
                </label>

                <input
                  id="gracePeriod"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={formData.grace_period_minutes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      grace_period_minutes: e.target.value,
                    })
                  }
                />
              </div>

            </div>

            <div className="policy-form-actions">

              <button
                type="button"
                className="policy-secondary-btn"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="policy-primary-btn"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Policy"}
              </button>

            </div>

          </form>

        </div>
      )}

      {/* POLICY HISTORY */}
      <div className="policy-history">

        <div className="policy-section-header">

          <h2>Policy History</h2>

          <button
            className="policy-secondary-btn"
            onClick={() => void loadPolicies()}
            disabled={loading || saving}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {loading ? (
          <p>Loading attendance policies...</p>
        ) : (

          <div className="policy-table-wrapper">

            <table className="policy-table">

              <thead>
                <tr>
                  <th>Policy ID</th>
                  <th>Full Day</th>
                  <th>Half Day</th>
                  <th>Check-In Deadline</th>
                  <th>Grace Period</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {policies.map((policy) => (
                  <tr key={policy.id}>

                    <td>#{policy.id}</td>

                    <td>{policy.full_day_hours} hrs</td>

                    <td>{policy.half_day_hours} hrs</td>

                    <td>
                      {formatTime(policy.check_in_deadline)}
                    </td>

                    <td>
                      {policy.grace_period_minutes} mins
                    </td>

                    <td>
                      <span
                        className={`policy-status ${
                          policy.is_active
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {policy.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td>
                      {new Date(
                        policy.updated_at
                      ).toLocaleDateString("en-IN")}
                    </td>

                    <td>
                      <div className="policy-row-actions">

                        <button
                          className="policy-edit-btn"
                          onClick={() => handleEdit(policy)}
                          disabled={saving || showForm}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        {!policy.is_active && (
                          <button
                            className="policy-activate-btn"
                            onClick={() =>
                              void handleActivate(policy.id)
                            }
                            disabled={saving || showForm}
                          >
                            <CheckCircle size={15} />
                            Activate
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>
                ))}

                {policies.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      No attendance policies found.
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