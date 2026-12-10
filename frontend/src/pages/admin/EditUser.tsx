import { useEffect, useState, useRef } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  UserPen,
  User,
  Mail,
  ShieldCheck,
  Save,
  LoaderCircle,
  AlertCircle
} from "lucide-react";

import {
  getUserById,
  updateUser,
  updateUserRole,
  type UserRole
} from "../../api/users";

import "./UserForm.css";

const EditUser = () => {

  const navigate = useNavigate();

  const { userId } = useParams();

  const id = Number(userId);

  // =====================================
  // FORM STATE
  // =====================================

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const [role, setRole] =
    useState<UserRole>("EMPLOYEE");

  const [originalRole, setOriginalRole] =
    useState<UserRole>("EMPLOYEE");

  const [isActive, setIsActive] =
    useState(true);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [userLoaded, setUserLoaded] =
    useState(false);

  const submitting = useRef(false);

  // =====================================
  // CURRENT LOGGED-IN USER
  // =====================================

  const [currentUserId] = useState<number | null>(() => {

    try {

      const storedUser =
        sessionStorage.getItem("user");

      return storedUser
        ? Number(JSON.parse(storedUser).id)
        : null;

    } catch {

      return null;

    }

  });

  const isCurrentUser = id === currentUserId;

  // =====================================
  // LOAD EXISTING USER DETAILS
  // =====================================

  useEffect(() => {

    let cancelled = false;

    const loadUser = async () => {

      try {

        setLoading(true);

        setError("");

        setUserLoaded(false);

        if (!Number.isInteger(id) || id <= 0) {

          throw new Error("Invalid user ID");

        }

        const data = await getUserById(id);

        if (cancelled) {
          return;
        }

        setName(data.name);

        setEmail(data.email);

        setRole(data.role);

        setOriginalRole(data.role);

        setIsActive(data.is_active);

        setUserLoaded(true);

      } catch (err: any) {

        if (cancelled) {
          return;
        }

        const detail = err.response?.data?.detail;

        setError(
          typeof detail === "string"
            ? detail
            : err.message || "Failed to load user"
        );

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }

    };

    loadUser();

    return () => {
      cancelled = true;
    };

  }, [id]);

  // =====================================
  // UPDATE USER INFORMATION
  // =====================================

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    if (
      submitting.current ||
      !userLoaded
    ) {

      return;

    }

    setError("");

    // NAME VALIDATION

    if (
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {

      setError(
        "Name must contain between 2 and 100 characters"
      );

      return;

    }

    // EMAIL VALIDATION

    if (
      !email.trim() ||
      email.trim().length > 150
    ) {

      setError("Please enter a valid email address");

      return;

    }

    // PREVENT ADMIN SELF-DEMOTION

    if (
      isCurrentUser &&
      role !== originalRole
    ) {

      setError("You cannot change your own role");

      return;

    }

    let informationUpdated = false;

    try {

      submitting.current = true;

      setSaving(true);

      // UPDATE NAME AND EMAIL

      const updatedUser = await updateUser(id, {

        name: name.trim(),

        email: email.trim().toLowerCase()

      });

      informationUpdated = true;

      setName(updatedUser.name);

      setEmail(updatedUser.email);

      // UPDATE CURRENT SESSION INFORMATION

      if (isCurrentUser) {

        try {

          const storedUser =
            sessionStorage.getItem("user");

          if (storedUser) {

            const sessionUser = JSON.parse(storedUser);

            sessionStorage.setItem(
              "user",
              JSON.stringify({
                ...sessionUser,
                ...updatedUser
              })
            );

          }

        } catch {

          // Server update remains successful.

        }

      }

      // UPDATE ROLE ONLY IF CHANGED

      if (role !== originalRole) {

        const roleUpdatedUser =
          await updateUserRole(id, {
            role
          });

        setOriginalRole(roleUpdatedUser.role);

        setRole(roleUpdatedUser.role);

      }

      navigate("/admin/users", {
        replace: true
      });

    } catch (err: any) {

      const detail = err.response?.data?.detail;

      let message = "Failed to update user";

      if (typeof detail === "string") {

        message = detail;

      } else if (Array.isArray(detail)) {

        message = detail
          .map((item) => item.msg || "Invalid value")
          .join(". ");

      }

      if (informationUpdated) {

        setError(
          `User information was saved, but the role update failed: ${message}`
        );

      } else {

        setError(message);

      }

    } finally {

      setSaving(false);

      submitting.current = false;

    }

  };

  // =====================================
  // LOADING STATE
  // =====================================

  if (loading) {

    return (

      <div className="uf-page">

        <div className="uf-loading">

          <LoaderCircle
            size={32}
            className="uf-spin"
          />

          <p>Loading user details...</p>

        </div>

      </div>

    );

  }

  // =====================================
  // USER NOT FOUND / API ERROR
  // =====================================

  if (!userLoaded) {

    return (

      <div className="uf-page">

        <button
          className="uf-back-btn"
          onClick={() =>
            navigate("/admin/users")
          }
        >

          <ArrowLeft size={18} />

          Back to Users

        </button>

        <div className="uf-error" role="alert">

          <AlertCircle size={20} />

          {error || "User not found"}

        </div>

      </div>

    );

  }

  // =====================================
  // EDIT USER PAGE
  // =====================================

  return (

    <div className="uf-page">

      {/* BACK BUTTON */}

      <button
        className="uf-back-btn"
        disabled={saving}
        onClick={() =>
          navigate("/admin/users")
        }
      >

        <ArrowLeft size={18} />

        Back to Users

      </button>

      {/* PAGE HEADER */}

      <div className="uf-page-header">

        <h1>Edit User</h1>

        <p>
          Update user information and system permissions
        </p>

      </div>

      {/* FORM CARD */}

      <div className="uf-card">

        <div className="uf-card-header">

          <div className="uf-header-icon">

            <UserPen size={26} />

          </div>

          <div>

            <h2>User Information</h2>

            <p>Editing user account #{id}</p>

          </div>

        </div>

        {/* ERROR MESSAGE */}

        {error && (

          <div className="uf-error" role="alert">

            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
            >

              ×

            </button>

          </div>

        )}

        {/* EDIT USER FORM */}

        <form onSubmit={handleSubmit}>

          <fieldset
            className="uf-fieldset"
            disabled={saving}
          >

            <div className="uf-form-grid">

              {/* FULL NAME */}

              <div className="uf-form-group">

                <label htmlFor="edit-user-name">

                  Full Name <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <User size={18} />

                  <input
                    id="edit-user-name"
                    type="text"
                    value={name}
                    placeholder="Enter full name"
                    maxLength={100}
                    required
                    onChange={(e) =>
                      setName(e.target.value)
                    }
                  />

                </div>

              </div>

              {/* EMAIL ADDRESS */}

              <div className="uf-form-group">

                <label htmlFor="edit-user-email">

                  Email Address <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <Mail size={18} />

                  <input
                    id="edit-user-email"
                    type="email"
                    value={email}
                    placeholder="Enter email address"
                    maxLength={150}
                    required
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                  />

                </div>

              </div>

              {/* USER ROLE */}

              <div className="uf-form-group uf-full-width">

                <label htmlFor="edit-user-role">

                  User Role <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <ShieldCheck size={18} />

                  <select
                    id="edit-user-role"
                    value={role}
                    disabled={isCurrentUser}
                    onChange={(e) =>
                      setRole(
                        e.target.value as UserRole
                      )
                    }
                  >

                    <option value="ADMIN">
                      Administrator
                    </option>

                    <option value="HR">
                      HR Manager
                    </option>

                    <option value="EMPLOYEE">
                      Employee
                    </option>

                  </select>

                </div>

                {isCurrentUser && (

                  <small>

                    You cannot change your own role.

                  </small>

                )}

              </div>

            </div>

            {/* ROLE INFORMATION */}

            <div className="uf-role-info">

              <ShieldCheck size={22} />

              <div>

                <strong>Role Permissions</strong>

                {role === "ADMIN" && (

                  <p>

                    Administrator access to employee,
                    payroll and user management.

                  </p>

                )}

                {role === "HR" && (

                  <p>

                    Access to authorized HR operations
                    and configured HR permissions.

                  </p>

                )}

                {role === "EMPLOYEE" && (

                  <p>

                    Access to personal employee services,
                    subject to employee record linking.

                  </p>

                )}

              </div>

            </div>

            {/* ROLE CHANGE WARNING */}

            {role !== originalRole && (

              <div className="uf-warning">

                <AlertCircle size={21} />

                <div>

                  <strong>Role Change Warning</strong>

                  <p>

                    This user's role will change from{" "}

                    <strong>{originalRole}</strong>

                    {" "}to{" "}

                    <strong>{role}</strong>.

                    System access permissions will
                    change accordingly.

                  </p>

                </div>

              </div>

            )}

            {/* ACCOUNT STATUS */}

            <div className="uf-account-info">

              <strong>

                Account Status:{" "}

                <span
                  className={
                    isActive
                      ? "uf-active-text"
                      : "uf-inactive-text"
                  }
                >

                  {isActive ? "Active" : "Inactive"}

                </span>

              </strong>

              <p>

                To activate or deactivate this account,
                use the User Management dashboard.

              </p>

            </div>

            {/* FORM ACTIONS */}

            <div className="uf-form-actions">

              <button
                type="button"
                className="uf-cancel-btn"
                onClick={() =>
                  navigate("/admin/users")
                }
              >

                Cancel

              </button>

              <button
                type="submit"
                className="uf-submit-btn"
                disabled={saving}
              >

                {saving ? (

                  <>

                    <LoaderCircle
                      size={18}
                      className="uf-spin"
                    />

                    Saving Changes...

                  </>

                ) : (

                  <>

                    <Save size={18} />

                    Save Changes

                  </>

                )}

              </button>

            </div>

          </fieldset>

        </form>

      </div>

    </div>

  );

};

export default EditUser;