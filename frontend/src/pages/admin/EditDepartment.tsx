
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import {
  getDepartmentById,
  updateDepartment,
  type Department,
} from "../../api/departments";

import "./Departments.css";

export default function EditDepartment() {
  const navigate = useNavigate();
  const { departmentId } = useParams();

  const [department, setDepartment] = useState<Department | null>(null);

  const [departmentName, setDepartmentName] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /* LOAD EXISTING DEPARTMENT */

  useEffect(() => {
    let active = true;

    const loadDepartment = async () => {
      const id = Number(departmentId);

      if (!Number.isInteger(id) || id <= 0) {
        setError("Invalid department ID.");
        setLoading(false);
        return;
      }

      try {
        const result = await getDepartmentById(id);

        if (!active) return;

        setDepartment(result);
        setDepartmentName(result.department_name);
        setDescription(result.description ?? "");
      } catch (err) {
        console.error("Load department error:", err);

        if (active) {
          setError("Failed to load department details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDepartment();

    return () => {
      active = false;
    };
  }, [departmentId]);

  /* UPDATE DEPARTMENT */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!department || saving) return;

    setError("");

    const name = departmentName.trim();

    if (!name) {
      setError("Department Name is required.");
      return;
    }

    if (name.length > 100) {
      setError("Department Name cannot exceed 100 characters.");
      return;
    }

    try {
      setSaving(true);

      await updateDepartment(department.id, {
        department_name: name,
        description: description.trim() || null,
      });

      navigate("/admin/departments", {
        replace: true,
      });
    } catch (err: unknown) {
      console.error("Update department error:", err);

      if (axios.isAxiosError(err)) {
        const detail: unknown = err.response?.data?.detail;

        setError(
          typeof detail === "string"
            ? detail
            : "Failed to update department."
        );
      } else {
        setError("Failed to update department.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="departments-page">
      <header className="departments-header">
        <h1>Edit Department</h1>
        <p>Update existing department details.</p>
      </header>

      <div className="departments-content">

        {loading && <p>Loading department details...</p>}

        {error && (
          <p className="departments-error" role="alert">
            {error}
          </p>
        )}

        {!loading && department && (
          <form onSubmit={handleSubmit}>

            <div className="department-form-grid">

              {/* DEPARTMENT CODE - READ ONLY */}
              <label>
                Department Code
                <input
                  type="text"
                  value={department.department_code}
                  readOnly
                  aria-readonly="true"
                />
              </label>

              {/* DEPARTMENT NAME */}
              <label>
                Department Name
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={departmentName}
                  onChange={(e) =>
                    setDepartmentName(e.target.value)
                  }
                  disabled={saving}
                />
              </label>

              {/* DESCRIPTION */}
              <label className="department-description-field">
                Description
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  disabled={saving}
                />
              </label>
            </div>

            <div className="department-form-actions">
              <button
                type="button"
                onClick={() =>
                  navigate("/admin/departments")
                }
                disabled={saving}
              >
                Cancel
              </button>

              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Update Department"}
              </button>
            </div>
          </form>
        )}

        {!loading && !department && (
          <div className="department-form-actions">
            <button
              type="button"
              onClick={() => navigate("/admin/departments")}
            >
              Back to Departments
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
