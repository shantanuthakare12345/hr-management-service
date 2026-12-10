
import { useState, type FormEvent } from "react";
import {
  createLeaveBalance,
  type CreateLeaveBalanceData,
} from "../../api/leaveBalances";

interface AddLeaveBalanceProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export default function AddLeaveBalance({
  onSuccess,
  onCancel,
}: AddLeaveBalanceProps) {
  const [employeeId, setEmployeeId] = useState("");
  const [leaveType, setLeaveType] = useState("CASUAL");
  const [year, setYear] = useState(
    String(new Date().getFullYear())
  );
  const [annualAllowance, setAnnualAllowance] = useState("12");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const data: CreateLeaveBalanceData = {
      employee_id: Number(employeeId),
      leave_type: leaveType,
      year: Number(year),
      annual_allowance: Number(annualAllowance),
    };

    if (
      !Number.isInteger(data.employee_id) ||
      data.employee_id <= 0 ||
      !Number.isInteger(data.year) ||
      data.year < 2000 ||
      !Number.isInteger(data.annual_allowance) ||
      data.annual_allowance < 0
    ) {
      setError("Please enter valid employee, year and allowance values.");
      return;
    }

    setSaving(true);

    try {
      await createLeaveBalance(data);
      onSuccess();
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Failed to create leave balance."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="add-leave-balance-form">
      <h2>Add Leave Balance</h2>

      <form onSubmit={handleSubmit}>
        <label htmlFor="balance-employee">Employee ID</label>
        <input
          id="balance-employee"
          type="number"
          min="1"
          required
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          placeholder="Enter employee ID"
        />

        <label htmlFor="balance-type">Leave Type</label>
        <select
          id="balance-type"
          value={leaveType}
          onChange={(e) => setLeaveType(e.target.value)}
        >
          <option value="CASUAL">CASUAL</option>
          <option value="SICK">SICK</option>
          <option value="EARNED">EARNED</option>
        </select>

        <label htmlFor="balance-year">Year</label>
        <input
          id="balance-year"
          type="number"
          min="2000"
          required
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />

        <label htmlFor="balance-allowance">Annual Allowance</label>
        <input
          id="balance-allowance"
          type="number"
          min="0"
          step="1"
          required
          value={annualAllowance}
          onChange={(e) => setAnnualAllowance(e.target.value)}
        />

        {error && <p role="alert">{error}</p>}

        <div className="form-actions">
          <button type="button" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Leave Balance"}
          </button>
        </div>
      </form>
    </div>
  );
}
