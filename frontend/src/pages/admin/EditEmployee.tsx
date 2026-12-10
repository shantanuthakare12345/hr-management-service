
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getEmployeeById,
  updateEmployee,
  type UpdateEmployeeData,
} from "../../api/employees";

import {
  getDepartments,
  type Department,
} from "../../api/departments";

import "./Employees.css";

export default function EditEmployee() {
  const navigate = useNavigate();
  const { employeeId } = useParams<{ employeeId: string }>();

  const id = Number(employeeId);

  const [form, setForm] = useState({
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* =====================================
     LOAD EMPLOYEE AND DEPARTMENTS
  ===================================== */

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        if (!Number.isInteger(id) || id <= 0) {
          throw new Error("Invalid employee ID.");
        }

        const [employee, departmentList] = await Promise.all([
          getEmployeeById(id),
          getDepartments(),
        ]);

        if (!active) return;

        setForm({
          employee_code: employee.employee_code,
          first_name: employee.first_name,
          last_name: employee.last_name,
          email: employee.email,
          phone: employee.phone ?? "",
          joining_date: employee.joining_date?.slice(0, 10) ?? "",
          designation: employee.designation ?? "",
          department_id: employee.department_id ?? 0,
        });

        setDepartments(
          departmentList.filter(
            (department) =>
              department.is_active ||
              department.id === employee.department_id
          )
        );
      } catch (err) {
        console.error("Load employee error:", err);

        if (active) {
          setError("Failed to load employee details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      active = false;
    };
  }, [id]);

  /* =====================================
     UPDATE FORM FIELD
  ===================================== */

  const updateField = (
    field: keyof typeof form,
    value: string | number
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /* =====================================
     SAVE UPDATED EMPLOYEE
  ===================================== */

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

    const employeeData: UpdateEmployeeData = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      joining_date: form.joining_date || null,
      designation: form.designation.trim() || null,
      department_id: form.department_id,
    };

    try {
      setSaving(true);

      await updateEmployee(id, employeeData);

      setSuccess("Employee updated successfully.");
      navigate("/admin/employees");
    } catch (err: unknown) {
      console.error("Update employee error:", err);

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
          : "Failed to update employee."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =====================================
     LOADING / ERROR
  ===================================== */

  if (loading) {
    return (
      <div className="employees-page">
        <p>Loading employee details...</p>
      </div>
    );
  }

  if (error && !form.employee_code) {
    return (
      <div className="employees-page">
        <p className="employees-error">{error}</p>
        <button onClick={() => navigate("/admin/employees")}>
          Back to Employees
        </button>
      </div>
    );
  }

  /* =====================================
     EDIT EMPLOYEE FORM
  ===================================== */

  return (
    <div className="employees-page">
      <header className="employees-header">
        <h1>Edit Employee</h1>
        <p>Update existing employee information.</p>
      </header>

      <div className="employees-content">
        <form onSubmit={handleSubmit}>
          <div className="employee-form-grid">

            <label>
              Employee Code
              <input
                value={form.employee_code}
                disabled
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
              />
            </label>

            <label>
              Phone
              <input
                type="tel"
                value={form.phone}
                onChange={(e) =>
                  updateField("phone", e.target.value)
                }
              />
            </label>

            <label>
              Joining Date
              <input
                type="date"
                value={form.joining_date}
                onChange={(e) =>
                  updateField("joining_date", e.target.value)
                }
              />
            </label>

            <label>
              Designation
              <input
                value={form.designation}
                onChange={(e) =>
                  updateField("designation", e.target.value)
                }
              />
            </label>

            <label>
              Department
              <select
                required
                value={form.department_id || ""}
                onChange={(e) =>
                  updateField(
                    "department_id",
                    Number(e.target.value)
                  )
                }
              >
                <option value="">Select Department</option>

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

            <button type="submit" disabled={saving}>
              {saving ? "Updating..." : "Update Employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
