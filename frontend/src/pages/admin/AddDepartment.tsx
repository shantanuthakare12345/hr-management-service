
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  createDepartment,
  type DepartmentCreate,
} from "../../api/departments";

import "./Departments.css";

export default function AddDepartment() {
  const navigate = useNavigate();

  const [form, setForm] = useState<DepartmentCreate>({
    department_code: "",
    department_name: "",
    description: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* =====================================
     UPDATE FORM FIELD
  ===================================== */

  const updateField = (
    field: keyof DepartmentCreate,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /* =====================================
     SUBMIT DEPARTMENT FORM
  ===================================== */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    const departmentCode = form.department_code.trim();
    const departmentName = form.department_name.trim();
    const description = form.description?.trim() || null;

    // Required field validation
    if (!departmentCode || !departmentName) {
      setError(
        "Department Code and Department Name are required."
      );
      return;
    }

    // Match database column lengths
    if (departmentCode.length > 50) {
      setError(
        "Department Code cannot exceed 50 characters."
      );
      return;
    }

    if (departmentName.length > 100) {
      setError(
        "Department Name cannot exceed 100 characters."
      );
      return;
    }

    try {
      setLoading(true);

      await createDepartment({
        department_code: departmentCode,
        department_name: departmentName,
        description,
      });

      setSuccess("Department created successfully.");

      // Return to Department Management
      navigate("/admin/departments", {
        replace: true,
      });
    } catch (err: unknown) {
      console.error("Create department error:", err);

      if (axios.isAxiosError(err)) {
        const detail: unknown = err.response?.data?.detail;

        setError(
          typeof detail === "string"
            ? detail
            : "Failed to create department."
        );
      } else {
        setError("Failed to create department.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="departments-page">

      {/* PAGE HEADER */}
      <header className="departments-header">
        <h1>Add Department</h1>
        <p>
          Create a new department in the HR Management System.
        </p>
      </header>

      <div className="departments-content">

        <form onSubmit={handleSubmit}>

          <div className="department-form-grid">

            {/* DEPARTMENT CODE */}
            <label>
              Department Code
              <input
                type="text"
                required
                maxLength={50}
                value={form.department_code}
                onChange={(e) =>
                  updateField(
                    "department_code",
                    e.target.value
                  )
                }
                placeholder="DEPT004"
                disabled={loading}
              />
            </label>

            {/* DEPARTMENT NAME */}
            <label>
              Department Name
              <input
                type="text"
                required
                maxLength={100}
                value={form.department_name}
                onChange={(e) =>
                  updateField(
                    "department_name",
                    e.target.value
                  )
                }
                placeholder="Enter department name"
                disabled={loading}
              />
            </label>

            {/* DESCRIPTION */}
            <label className="department-description-field">
              Description
              <textarea
                rows={4}
                value={form.description ?? ""}
                onChange={(e) =>
                  updateField(
                    "description",
                    e.target.value
                  )
                }
                placeholder="Enter department description"
                disabled={loading}
              />
            </label>

          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <p className="departments-error" role="alert">
              {error}
            </p>
          )}

          {/* SUCCESS MESSAGE */}
          {success && (
            <p className="departments-success" role="status">
              {success}
            </p>
          )}

          {/* FORM ACTIONS */}
          <div className="department-form-actions">

            <button
              type="button"
              onClick={() =>
                navigate("/admin/departments")
              }
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Saving..."
                : "Save Department"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}
