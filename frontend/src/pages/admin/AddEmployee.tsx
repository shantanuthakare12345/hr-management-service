
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  createEmployee,
  type CreateEmployeeData,
} from "../../api/employees";

import {
  getDepartments,
  type Department,
} from "../../api/departments";

import "./Employees.css";

export default function AddEmployee() {
  const navigate = useNavigate();

  const [form, setForm] = useState<CreateEmployeeData>({
    employee_code: "",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    joining_date: "",
    designation: "",
    department_id: 0,
  });

  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentsError, setDepartmentsError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* LOAD DEPARTMENTS FROM FASTAPI */

  useEffect(() => {
    let active = true;

    const loadDepartments = async () => {
      try {
        const result = await getDepartments();

        if (active) {
          setDepartments(result.filter((dept) => dept.is_active));
        }
      } catch (err) {
        console.error("Departments API error:", err);

        if (active) {
          setDepartmentsError("Failed to load departments.");
        }
      } finally {
        if (active) {
          setDepartmentsLoading(false);
        }
      }
    };

    loadDepartments();

    return () => {
      active = false;
    };
  }, []);

  /* UPDATE FORM FIELD */

  const updateField = (
    field: keyof CreateEmployeeData,
    value: string | number
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /* SUBMIT EMPLOYEE FORM */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (form.department_id <= 0) {
      setError("Please select a department.");
      return;
    }

    try {
      setLoading(true);

      await createEmployee(form);

      setSuccess("Employee created successfully.");

      setTimeout(() => {
        navigate("/admin/employees");
      }, 1000);
    } catch (err: unknown) {
      console.error("Create employee error:", err);

      const detail = (
        err as {
          response?: {
            data?: { detail?: unknown };
          };
        }
      ).response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Failed to create employee."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="employees-page">
      <header className="employees-header">
        <h1>Add Employee</h1>
        <p>Register a new employee in the HR Management System.</p>
      </header>

      <div className="employees-content">
        <form onSubmit={handleSubmit}>
          <div className="employee-form-grid">

            <label>
              Employee Code
              <input
                required
                value={form.employee_code}
                onChange={(e) =>
                  updateField("employee_code", e.target.value)
                }
                placeholder="EMP005"
              />
            </label>

            <label>
              First Name
              <input
                required
                value={form.first_name}
                onChange={(e) =>
                  updateField("first_name", e.target.value)
                }
                placeholder="Enter first name"
              />
            </label>

            <label>
              Last Name
              <input
                required
                value={form.last_name}
                onChange={(e) =>
                  updateField("last_name", e.target.value)
                }
                placeholder="Enter last name"
              />
            </label>

            <label>
              Email
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  updateField("email", e.target.value)
                }
                placeholder="employee@company.com"
              />
            </label>

            <label>
              Phone
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) =>
                  updateField("phone", e.target.value)
                }
                placeholder="Enter phone number"
              />
            </label>

            <label>
              Joining Date
              <input
                type="date"
                required
                value={form.joining_date}
                onChange={(e) =>
                  updateField("joining_date", e.target.value)
                }
              />
            </label>

            <label>
              Designation
              <input
                required
                value={form.designation}
                onChange={(e) =>
                  updateField("designation", e.target.value)
                }
                placeholder="Software Developer"
              />
            </label>

            {/* DEPARTMENT DROPDOWN */}
            <label>
              Department
              <select
                required
                value={form.department_id || ""}
                disabled={departmentsLoading}
                onChange={(e) =>
                  updateField(
                    "department_id",
                    Number(e.target.value)
                  )
                }
              >
                <option value="">
                  {departmentsLoading
                    ? "Loading departments..."
                    : "Select Department"}
                </option>

                {departments.map((department) => (
                  <option
                    key={department.id}
                    value={department.id}
                  >
                    {department.department_name}
                  </option>
                ))}
              </select>
            </label>

          </div>

          {departmentsError && (
            <p className="employees-error">
              {departmentsError}
            </p>
          )}

          {!departmentsLoading &&
            !departmentsError &&
            departments.length === 0 && (
              <p className="employees-error">
                No active departments available.
              </p>
            )}

          {error && (
            <p className="employees-error">{error}</p>
          )}

          {success && (
            <p role="status">{success}</p>
          )}

          <div className="employee-form-actions">
            <button
              type="button"
              onClick={() => navigate("/admin/employees")}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                departmentsLoading ||
                !!departmentsError ||
                departments.length === 0
              }
            >
              {loading ? "Saving..." : "Save Employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
