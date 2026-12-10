
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getDepartmentsManagement,
  changeDepartmentStatus,
  type Department,
  type DepartmentStatusFilter,
} from "../../api/departments";

import "./Departments.css";

export default function Departments() {
  const navigate = useNavigate();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalDepartments, setTotalDepartments] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<DepartmentStatusFilter>("all");

  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  /* =====================================
     SEARCH DEBOUNCE
  ===================================== */

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);

    return () => clearTimeout(timeout);
  }, [search]);

  /* =====================================
     LOAD DEPARTMENTS
  ===================================== */

  useEffect(() => {
    let cancelled = false;

    const loadDepartments = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await getDepartmentsManagement(
          page,
          10,
          debouncedSearch,
          statusFilter
        );

        if (cancelled) return;

        setDepartments(result.departments);
        setTotalPages(result.total_pages);
        setTotalDepartments(result.total_departments);
      } catch (err) {
        if (cancelled) return;

        console.error("Department API error:", err);
        setError("Failed to load departments.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadDepartments();

    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, statusFilter, refreshKey]);

  /* =====================================
     SEARCH HANDLER
  ===================================== */

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  /* =====================================
     STATUS FILTER HANDLER
  ===================================== */

  const handleStatusFilterChange = (
    value: DepartmentStatusFilter
  ) => {
    setStatusFilter(value);
    setPage(1);
  };

  /* =====================================
     ACTIVATE / DEACTIVATE
  ===================================== */

  const handleChangeStatus = async (department: Department) => {
    const newStatus = !department.is_active;
    const action = newStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${department.department_name}?`
    );

    if (!confirmed) return;

    setUpdatingId(department.id);
    setError("");

    try {
      await changeDepartmentStatus(department.id, newStatus);

      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      console.error("Department status update error:", err);
      setError(`Failed to ${action} department.`);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="departments-page">

      {/* PAGE HEADER */}
      <div className="departments-header">
        <div>
          <h1>Department Management</h1>
          <p>View and manage department records</p>
        </div>
      </div>

      <div className="departments-content">

        {/* SEARCH, FILTER AND ADD */}
        <div className="departments-toolbar">

          <input
            type="text"
            placeholder="Search departments..."
            aria-label="Search departments"
            value={search}
            onChange={(e) =>
              handleSearchChange(e.target.value)
            }
          />

          <select
            className="department-status-filter"
            value={statusFilter}
            onChange={(e) =>
              handleStatusFilterChange(
                e.target.value as DepartmentStatusFilter
              )
            }
            aria-label="Filter departments by status"
          >
            <option value="all">All Departments</option>
            <option value="active">Active Departments</option>
            <option value="inactive">Inactive Departments</option>
          </select>

          {/* ADD DEPARTMENT */}
          <button
            type="button"
            className="add-department-btn"
            onClick={() =>
              navigate("/admin/departments/add")
            }
          >
            + Add Department
          </button>
        </div>

        {/* LOADING */}
        {loading && <p>Loading departments...</p>}

        {/* ERROR */}
        {error && (
          <p className="departments-error" role="alert">
            {error}
          </p>
        )}

        {/* TABLE */}
        {!loading && (
          <>
            <div className="departments-table-wrapper">
              <table className="departments-table">
                <thead>
                  <tr>
                    <th>Department Code</th>
                    <th>Department Name</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {departments.map((department) => (
                    <tr key={department.id}>

                      <td>{department.department_code}</td>

                      <td>{department.department_name}</td>

                      <td>{department.description ?? "-"}</td>

                      <td>
                        <span
                          className={
                            department.is_active
                              ? "department-status active"
                              : "department-status inactive"
                          }
                        >
                          {department.is_active
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="department-actions">

                          {/* EDIT DEPARTMENT - ENABLED */}
                          <button
                            type="button"
                            className="edit-department-btn"
                            onClick={() =>
                              navigate(
                                `/admin/departments/edit/${department.id}`
                              )
                            }
                            disabled={updatingId !== null}
                          >
                            ✎ Edit
                          </button>

                          {/* ACTIVATE / DEACTIVATE */}
                          <button
                            type="button"
                            className={
                              department.is_active
                                ? "deactivate-department-btn"
                                : "activate-department-btn"
                            }
                            onClick={() =>
                              handleChangeStatus(department)
                            }
                            disabled={updatingId !== null}
                          >
                            {updatingId === department.id
                              ? "Updating..."
                              : department.is_active
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}

                  {departments.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="departments-empty"
                      >
                        No departments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="departments-pagination">
              <button
                type="button"
                disabled={loading || page <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
              >
                Previous
              </button>

              <span>
                Page {page} of {Math.max(totalPages, 1)}
                {" | "}
                Total: {totalDepartments}
              </span>

              <button
                type="button"
                disabled={loading || page >= totalPages}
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
