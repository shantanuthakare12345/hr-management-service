
import { useState, type FormEvent } from "react";
import axios from "axios";

import {
  updateLeaveBalance,
  type LeaveBalance,
} from "../../api/leaveBalances";

interface EditLeaveBalanceProps {
  balance: LeaveBalance;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function EditLeaveBalance({
  balance,
  onSuccess,
  onCancel,
}: EditLeaveBalanceProps) {
  const [allowance, setAllowance] = useState(
    String(balance.annual_allowance)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const newAllowance = Number(allowance);

    if (
      allowance.trim() === "" ||
      !Number.isInteger(newAllowance) ||
      newAllowance < 0
    ) {
      setError("Enter a valid non-negative whole number.");
      return;
    }

    if (newAllowance < balance.leaves_taken) {
      setError(
        "Annual allowance cannot be less than leaves already taken."
      );
      return;
    }

    setSaving(true);

    try {
      await updateLeaveBalance(balance.id, {
        annual_allowance: newAllowance,
      });

      onSuccess();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;

        setError(
          typeof detail === "string"
            ? detail
            : "Failed to update leave balance."
        );
      } else {
        setError("Failed to update leave balance.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="edit-leave-balance-form">
      <h2>Edit Leave Balance</h2>

      <form onSubmit={handleSubmit}>

        <label>Employee ID</label>
        <input
          type="text"
          value={balance.employee_id}
          readOnly
        />

        <label>Leave Type</label>
        <input
          type="text"
          value={balance.leave_type}
          readOnly
        />

        <label>Year</label>
        <input
          type="text"
          value={balance.year}
          readOnly
        />

        <label>Leaves Taken</label>
        <input
          type="text"
          value={balance.leaves_taken}
          readOnly
        />

        <label htmlFor="edit-annual-allowance">
          Annual Allowance
        </label>
        <input
          id="edit-annual-allowance"
          type="number"
          min={balance.leaves_taken}
          step="1"
          required
          value={allowance}
          onChange={(e) => setAllowance(e.target.value)}
        />

        {error && <p role="alert">{error}</p>}

        <div className="form-actions">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>

          <button type="submit" disabled={saving}>
            {saving ? "Updating..." : "Update Balance"}
          </button>
        </div>

      </form>
    </div>
  );
}
