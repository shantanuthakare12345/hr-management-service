import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Users as UsersIcon,
  UserCheck,
  UserX,
  ShieldCheck,
  Search,
  Plus,
  Pencil,
  KeyRound,
  Power,
  RefreshCw
} from "lucide-react";

import {
  getUsers,
  updateUserStatus,
  type User,
  type UserRole
} from "../../api/users";

import "./Users.css";

// =====================================
// USER MANAGEMENT COMPONENT
// =====================================

const Users = () => {

  const navigate = useNavigate();

  // =====================================
  // STATE MANAGEMENT
  // =====================================

  const [users, setUsers] = useState<User[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [roleFilter, setRoleFilter] =
    useState<UserRole | "ALL">("ALL");

  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [processingId, setProcessingId] =
    useState<number | null>(null);

  const [currentUserId] = useState<number | null>(() => {

    try {

      const storedUser = sessionStorage.getItem("user");

      return storedUser
        ? Number(JSON.parse(storedUser).id)
        : null;

    } catch {

      return null;

    }

  });

  // =====================================
  // LOAD USERS
  // =====================================

  const loadUsers = async () => {

    try {

      setLoading(true);
      setError("");

      const data = await getUsers();

      setUsers(data);

    } catch (err: any) {

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Failed to load users"
      );

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {

    loadUsers();

  }, []);

  // =====================================
  // SUMMARY STATISTICS
  // =====================================

  const totalUsers = users.length;

  const activeUsers = users.filter(
    (user) => user.is_active
  ).length;

  const inactiveUsers = users.filter(
    (user) => !user.is_active
  ).length;

  const adminUsers = users.filter(
    (user) => user.role === "ADMIN"
  ).length;

  const activeAdmins = users.filter(
    (user) =>
      user.role === "ADMIN" && user.is_active
  ).length;

  // =====================================
  // SEARCH AND FILTER
  // =====================================

  const filteredUsers = users.filter((user) => {

    const searchValue = search.trim().toLowerCase();

    const matchesSearch =
      user.name.toLowerCase().includes(searchValue) ||
      user.email.toLowerCase().includes(searchValue) ||
      String(user.id).includes(searchValue);

    const matchesRole =
      roleFilter === "ALL" ||
      user.role === roleFilter;

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && user.is_active) ||
      (statusFilter === "INACTIVE" && !user.is_active);

    return (
      matchesSearch &&
      matchesRole &&
      matchesStatus
    );

  });

  // =====================================
  // ACTIVATE / DEACTIVATE USER
  // =====================================

  const handleStatusChange = async (user: User) => {

    if (processingId !== null) {
      return;
    }

    if (
      user.is_active &&
      user.id === currentUserId
    ) {

      setSuccess("");
      setError("You cannot deactivate your own account");

      return;

    }

    if (
      user.is_active &&
      user.role === "ADMIN" &&
      activeAdmins <= 1
    ) {

      setSuccess("");
      setError("Cannot deactivate the last active administrator");

      return;

    }

    const action = user.is_active
      ? "deactivate"
      : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}?`
    );

    if (!confirmed) {
      return;
    }

    try {

      setProcessingId(user.id);

      setError("");
      setSuccess("");

      const updatedUser = await updateUserStatus(
        user.id,
        {
          is_active: !user.is_active
        }
      );

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          item.id === updatedUser.id
            ? updatedUser
            : item
        )
      );

      setSuccess(
        `User ${action}d successfully`
      );

    } catch (err: any) {

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : `Failed to ${action} user`
      );

    } finally {

      setProcessingId(null);

    }

  };

  // =====================================
  // CLEAR FILTERS
  // =====================================

  const clearFilters = () => {

    setSearch("");
    setRoleFilter("ALL");
    setStatusFilter("ALL");

  };

  // =====================================
  // USER INITIALS
  // =====================================

  const getInitials = (name: string) => {

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() || "")
      .join("");

  };

  // =====================================
  // PAGE UI
  // =====================================

  return (

    <div className="um-page">

      {/* PAGE HEADER */}

      <div className="um-header">

        <div>

          <h1>User Management</h1>

          <p>
            Manage user accounts, roles and system access
          </p>

        </div>

        <button
          className="um-add-btn"
          onClick={() => navigate("/admin/users/add")}
        >

          <Plus size={19} />

          Add User

        </button>

      </div>

      {/* SUCCESS MESSAGE */}

      {success && (

        <div className="um-success" role="status">

          {success}

          <button onClick={() => setSuccess("")}>
            ×
          </button>

        </div>

      )}

      {/* ERROR MESSAGE */}

      {error && (

        <div className="um-error" role="alert">

          {error}

          <button onClick={() => setError("")}>
            ×
          </button>

        </div>

      )}

      {/* SUMMARY CARDS */}

      <div className="um-summary-grid">

        <div className="um-summary-card">

          <div className="um-card-icon um-blue">

            <UsersIcon size={25} />

          </div>

          <div>

            <p>Total Users</p>

            <h2>{totalUsers}</h2>

          </div>

        </div>

        <div className="um-summary-card">

          <div className="um-card-icon um-green">

            <UserCheck size={25} />

          </div>

          <div>

            <p>Active Users</p>

            <h2>{activeUsers}</h2>

          </div>

        </div>

        <div className="um-summary-card">

          <div className="um-card-icon um-red">

            <UserX size={25} />

          </div>

          <div>

            <p>Inactive Users</p>

            <h2>{inactiveUsers}</h2>

          </div>

        </div>

        <div className="um-summary-card">

          <div className="um-card-icon um-purple">

            <ShieldCheck size={25} />

          </div>

          <div>

            <p>Administrators</p>

            <h2>{adminUsers}</h2>

          </div>

        </div>

      </div>

      {/* USERS TABLE SECTION */}

      <div className="um-table-card">

        <div className="um-table-header">

          <div>

            <h2>All Users</h2>

            <p>View and manage registered user accounts</p>

          </div>

          <button
            className="um-refresh-btn"
            onClick={loadUsers}
            disabled={loading || processingId !== null}
          >

            <RefreshCw
              size={17}
              className={loading ? "um-spin" : ""}
            />

            Refresh

          </button>

        </div>

        {/* FILTERS */}

        <div className="um-filters">

          <div className="um-search">

            <Search size={19} />

            <input
              type="text"
              placeholder="Search by name, email or ID..."
              aria-label="Search users"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) =>
              setRoleFilter(
                e.target.value as UserRole | "ALL"
              )
            }
          >

            <option value="ALL">All Roles</option>

            <option value="ADMIN">Admin</option>

            <option value="HR">HR</option>

            <option value="EMPLOYEE">Employee</option>

          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value)
            }
          >

            <option value="ALL">All Status</option>

            <option value="ACTIVE">Active</option>

            <option value="INACTIVE">Inactive</option>

          </select>

          <button
            className="um-clear-btn"
            onClick={clearFilters}
          >

            Clear Filters

          </button>

        </div>

        {/* LOADING STATE */}

        {loading ? (

          <div className="um-empty">

            <RefreshCw
              size={28}
              className="um-spin"
            />

            <p>Loading users...</p>

          </div>

        ) : filteredUsers.length === 0 ? (

          <div className="um-empty">

            <UsersIcon size={38} />

            <h3>No users found</h3>

            <p>Try changing your search or filters.</p>

          </div>

        ) : (

          <div className="um-table-wrapper">

            <table className="um-table">

              <thead>

                <tr>

                  <th>ID</th>

                  <th>User</th>

                  <th>Email Address</th>

                  <th>Role</th>

                  <th>Status</th>

                  <th>Actions</th>

                </tr>

              </thead>

              <tbody>

                {filteredUsers.map((user) => (

                  <tr key={user.id}>

                    <td>#{user.id}</td>

                    <td>

                      <div className="um-user-info">

                        <div className="um-avatar">

                          {getInitials(user.name)}

                        </div>

                        <div>

                          <strong>{user.name}</strong>

                          {user.id === currentUserId && (

                            <span className="um-current-user">

                              You

                            </span>

                          )}

                        </div>

                      </div>

                    </td>

                    <td>{user.email}</td>

                    <td>

                      <span
                        className={
                          `um-role um-role-${user.role.toLowerCase()}`
                        }
                      >

                        {user.role}

                      </span>

                    </td>

                    <td>

                      <span
                        className={
                          `um-status ${
                            user.is_active
                              ? "um-active"
                              : "um-inactive"
                          }`
                        }
                      >

                        <span className="um-status-dot" />

                        {user.is_active
                          ? "Active"
                          : "Inactive"}

                      </span>

                    </td>

                    <td>

                      <div className="um-actions">

                        {/* EDIT USER */}

                        <button
                          className="um-action-btn um-edit-btn"
                          title="Edit User"
                          aria-label={`Edit ${user.name}`}
                          disabled={processingId !== null}
                          onClick={() =>
                            navigate(
                              `/admin/users/edit/${user.id}`
                            )
                          }
                        >

                          <Pencil size={17} />

                        </button>

                        {/* RESET PASSWORD */}

                        <button
                          className="um-action-btn um-password-btn"
                          title="Reset Password"
                          aria-label={`Reset password for ${user.name}`}
                          disabled={processingId !== null}
                          onClick={() =>
                            navigate(
                              `/admin/users/reset-password/${user.id}`
                            )
                          }
                        >

                          <KeyRound size={17} />

                        </button>

                        {/* ACTIVATE / DEACTIVATE */}

                        <button
                          className={
                            `um-action-btn ${
                              user.is_active
                                ? "um-deactivate-btn"
                                : "um-activate-btn"
                            }`
                          }
                          title={
                            user.is_active
                              ? "Deactivate User"
                              : "Activate User"
                          }
                          aria-label={
                            `${user.is_active ? "Deactivate" : "Activate"} ${user.name}`
                          }
                          disabled={
                            processingId !== null ||
                            (
                              user.is_active &&
                              (
                                user.id === currentUserId ||
                                (
                                  user.role === "ADMIN" &&
                                  activeAdmins <= 1
                                )
                              )
                            )
                          }
                          onClick={() =>
                            handleStatusChange(user)
                          }
                        >

                          {processingId === user.id ? (

                            <RefreshCw
                              size={17}
                              className="um-spin"
                            />

                          ) : (

                            <Power size={17} />

                          )}

                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* TABLE FOOTER */}

        {!loading && (

          <div className="um-table-footer">

            Showing {filteredUsers.length} of {totalUsers} users

          </div>

        )}

      </div>

    </div>

  );

};

export default Users;