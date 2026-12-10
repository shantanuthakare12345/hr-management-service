import { useState, useRef } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  UserPlus,
  User,
  Mail,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  Save,
  LoaderCircle
} from "lucide-react";

import {
  createUser,
  type UserRole
} from "../../api/users";

import "./UserForm.css";

const AddUser = () => {

  const navigate = useNavigate();

  // =====================================
  // FORM STATE
  // =====================================

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [role, setRole] =
    useState<UserRole>("EMPLOYEE");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const submitting = useRef(false);

  // =====================================
  // CREATE USER
  // =====================================

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    if (submitting.current) {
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

    // PASSWORD VALIDATION

    if (
      Array.from(password).length < 8 ||
      !password.trim()
    ) {

      setError(
        "Password must contain at least 8 characters"
      );

      return;

    }

    if (
      new TextEncoder().encode(password).length > 72
    ) {

      setError("Password must not exceed 72 bytes");

      return;

    }

    // CONFIRM PASSWORD VALIDATION

    if (password !== confirmPassword) {

      setError("Passwords do not match");

      return;

    }

    try {

      submitting.current = true;

      setLoading(true);

      await createUser({

        name: name.trim(),

        email: email.trim().toLowerCase(),

        password,

        role

      });

      navigate("/admin/users", {
        replace: true
      });

    } catch (err: any) {

      const detail = err.response?.data?.detail;

      if (typeof detail === "string") {

        setError(detail);

      } else if (Array.isArray(detail)) {

        setError(
          detail
            .map((item) => item.msg || "Invalid value")
            .join(". ")
        );

      } else {

        setError("Failed to create user account");

      }

    } finally {

      setLoading(false);

      submitting.current = false;

    }

  };

  // =====================================
  // PAGE UI
  // =====================================

  return (

    <div className="uf-page">

      {/* BACK BUTTON */}

      <button
        className="uf-back-btn"
        disabled={loading}
        onClick={() => navigate("/admin/users")}
      >

        <ArrowLeft size={18} />

        Back to Users

      </button>

      {/* PAGE HEADER */}

      <div className="uf-page-header">

        <h1>Add New User</h1>

        <p>
          Create a new user account and assign system access
        </p>

      </div>

      {/* FORM CARD */}

      <div className="uf-card">

        <div className="uf-card-header">

          <div className="uf-header-icon">

            <UserPlus size={26} />

          </div>

          <div>

            <h2>User Information</h2>

            <p>Enter the details of the new user</p>

          </div>

        </div>

        {/* ERROR MESSAGE */}

        {error && (

          <div className="uf-error" role="alert">

            {error}

            <button
              type="button"
              onClick={() => setError("")}
            >

              ×

            </button>

          </div>

        )}

        {/* CREATE USER FORM */}

        <form onSubmit={handleSubmit}>

          <fieldset
            className="uf-fieldset"
            disabled={loading}
          >

            <div className="uf-form-grid">

              {/* FULL NAME */}

              <div className="uf-form-group">

                <label htmlFor="user-name">

                  Full Name <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <User size={18} />

                  <input
                    id="user-name"
                    type="text"
                    placeholder="Enter full name"
                    value={name}
                    onChange={(e) =>
                      setName(e.target.value)
                    }
                    maxLength={100}
                    required
                  />

                </div>

              </div>

              {/* EMAIL ADDRESS */}

              <div className="uf-form-group">

                <label htmlFor="user-email">

                  Email Address <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <Mail size={18} />

                  <input
                    id="user-email"
                    type="email"
                    placeholder="Enter email address"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    maxLength={150}
                    autoComplete="off"
                    required
                  />

                </div>

              </div>

              {/* PASSWORD */}

              <div className="uf-form-group">

                <label htmlFor="user-password">

                  Password <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <Lock size={18} />

                  <input
                    id="user-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="uf-password-toggle"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >

                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />
                    }

                  </button>

                </div>

                <small>

                  Minimum 8 characters

                </small>

              </div>

              {/* CONFIRM PASSWORD */}

              <div className="uf-form-group">

                <label htmlFor="confirm-password">

                  Confirm Password <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <Lock size={18} />

                  <input
                    id="confirm-password"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="uf-password-toggle"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                  >

                    {showConfirmPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />
                    }

                  </button>

                </div>

                {confirmPassword &&
                  password !== confirmPassword && (

                  <small className="uf-validation-error">

                    Passwords do not match

                  </small>

                )}

              </div>

              {/* USER ROLE */}

              <div className="uf-form-group uf-full-width">

                <label htmlFor="user-role">

                  User Role <span>*</span>

                </label>

                <div className="uf-input-wrapper">

                  <ShieldCheck size={18} />

                  <select
                    id="user-role"
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as UserRole)
                    }
                    required
                  >

                    <option value="EMPLOYEE">

                      Employee

                    </option>

                    <option value="HR">

                      HR Manager

                    </option>

                    <option value="ADMIN">

                      Administrator

                    </option>

                  </select>

                </div>

              </div>

            </div>

            {/* ROLE INFORMATION */}

            <div className="uf-role-info">

              <ShieldCheck size={22} />

              <div>

                <strong>

                  Role Permissions

                </strong>

                {role === "ADMIN" && (

                  <p>

                    Full administrator access, including
                    employee, payroll and user management.

                  </p>

                )}

                {role === "HR" && (

                  <p>

                    Access to authorized HR operations,
                    subject to configured permissions.

                  </p>

                )}

                {role === "EMPLOYEE" && (

                  <p>

                    Access to personal employee services.
                    An employee record must be linked
                    for employee-specific functionality.

                  </p>

                )}

              </div>

            </div>

            {/* ACCOUNT INFORMATION */}

            <div className="uf-account-info">

              <strong>Account Status: Active</strong>

              <p>

                The new user account will be active
                by default.

              </p>

            </div>

            {/* FORM BUTTONS */}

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
                disabled={loading}
              >

                {loading ? (

                  <>

                    <LoaderCircle
                      size={18}
                      className="uf-spin"
                    />

                    Creating User...

                  </>

                ) : (

                  <>

                    <Save size={18} />

                    Create User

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

export default AddUser;