
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getEmployees,
  changeEmployeeStatus,
  type Employee,
} from "../../api/employees";

import "./Employees.css";

export default function Employees() {
  const navigate = useNavigate();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  /* =====================================
     LOAD EMPLOYEES
  ===================================== */

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getEmployees(page, 10);

      setEmployees(result.employees);
      setTotalPages(result.total_pages);
    } catch (err) {
      console.error("Employee API error:", err);
      setError("Failed to load employees.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  /* =====================================
     SEARCH AND STATUS FILTER
  ===================================== */

  const filteredEmployees = employees.filter((employee) => {
    const value = search.trim().toLowerCase();

    const matchesSearch =
      employee.employee_code.toLowerCase().includes(value) ||
      employee.first_name.toLowerCase().includes(value) ||
      employee.last_name.toLowerCase().includes(value) ||
      employee.email.toLowerCase().includes(value);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && employee.is_active) ||
      (statusFilter === "inactive" && !employee.is_active);

    return matchesSearch && matchesStatus;
  });

  /* =====================================
     ADD EMPLOYEE
  ===================================== */

  const handleAddEmployee = () => {
    navigate("/admin/employees/add");
  };

  /* =====================================
     EDIT EMPLOYEE
  ===================================== */

  const handleEditEmployee = (employeeId: number) => {
    navigate(`/admin/employees/edit/${employeeId}`);
  };

  /* =====================================
     ACTIVATE / DEACTIVATE EMPLOYEE
  ===================================== */

  const handleChangeStatus = async (employee: Employee) => {
    const newStatus = !employee.is_active;
    const action = newStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ` +
      `${employee.first_name} ${employee.last_name}?`
    );

    if (!confirmed) {
      return;
    }

    setUpdatingId(employee.id);
    setError("");

    try {
      await changeEmployeeStatus(employee.id, newStatus);
      await loadEmployees();
    } catch (err) {
      console.error("Employee status update error:", err);

      setError(
        `Failed to ${action} employee. Please try again.`
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="employees-page">

      {/* PAGE HEADER */}
      <div className="employees-header">
        <div>
          <h1>Employee Management</h1>
          <p>View and manage employee records</p>
        </div>
      </div>

      {/* EMPLOYEE CONTENT */}
      <div className="employees-content">

        {/* SEARCH, FILTER AND ADD */}
        <div className="employees-toolbar">

          {/* SEARCH INPUT */}
          <input
            type="text"
            placeholder="Search employees..."
            aria-label="Search employees"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {/* STATUS FILTER */}
          <select
            className="employee-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter employees by status"
          >
            <option value="all">All Employees</option>
            <option value="active">Active Employees</option>
            <option value="inactive">Inactive Employees</option>
          </select>

          {/* ADD EMPLOYEE */}
          <button
            type="button"
            className="add-employee-btn"
            onClick={handleAddEmployee}
          >
            + Add Employee
          </button>
        </div>

        {/* LOADING */}
        {loading && <p>Loading employees...</p>}

        {/* ERROR */}
        {error && (
          <p className="employees-error">{error}</p>
        )}

        {/* EMPLOYEE TABLE */}
        {!loading && (
          <>
            <div className="employees-table-wrapper">
              <table className="employees-table">
                <thead>
                  <tr>
                    <th>Employee Code</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredEmployees.map((employee) => (
                    <tr key={employee.id}>

                      {/* EMPLOYEE CODE */}
                      <td>{employee.employee_code}</td>

                      {/* NAME */}
                      <td>
                        {employee.first_name}{" "}
                        {employee.last_name}
                      </td>

                      {/* EMAIL */}
                      <td>{employee.email}</td>

                      {/* DEPARTMENT */}
                      <td>
                        {employee.department_name ?? "-"}
                      </td>

                      {/* DESIGNATION */}
                      <td>{employee.designation ?? "-"}</td>

                      {/* STATUS */}
                      <td>
                        <span
                          className={
                            employee.is_active
                              ? "employee-status active"
                              : "employee-status inactive"
                          }
                        >
                          {employee.is_active
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>

                      {/* ACTION BUTTONS */}
                      <td>
                        <div className="employee-actions">

                          {/* EDIT */}
                          <button
                            type="button"
                            className="edit-employee-btn"
                            onClick={() =>
                              handleEditEmployee(employee.id)
                            }
                            disabled={updatingId !== null}
                          >
                            ✎ Edit
                          </button>

                          {/* ACTIVATE / DEACTIVATE */}
                          <button
                            type="button"
                            className={
                              employee.is_active
                                ? "deactivate-employee-btn"
                                : "activate-employee-btn"
                            }
                            onClick={() =>
                              handleChangeStatus(employee)
                            }
                            disabled={updatingId !== null}
                          >
                            {updatingId === employee.id
                              ? "Updating..."
                              : employee.is_active
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}

                  {/* EMPTY TABLE */}
                  {filteredEmployees.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="employees-empty"
                      >
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="employees-pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>

              <span>
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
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
