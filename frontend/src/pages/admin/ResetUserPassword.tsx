import { useEffect, useState, useRef } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  CheckCircle
} from "lucide-react";

import {
  getUserById,
  resetUserPassword,
  type User
} from "../../api/users";

import "./UserForm.css";

const ResetUserPassword = () => {

  const navigate = useNavigate();

  const { userId } = useParams();

  const id = Number(userId);

  // =====================================
  // STATE MANAGEMENT
  // =====================================

  const [user, setUser] =
    useState<User | null>(null);

  const [password, setPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const submitting = useRef(false);

  // =====================================
  // LOAD USER DETAILS
  // =====================================

  useEffect(() => {

    let cancelled = false;

    const loadUser = async () => {

      try {

        setLoading(true);

        setError("");

        setSuccess("");

        setUser(null);

        setPassword("");

        setConfirmPassword("");

        if (!Number.isInteger(id) || id <= 0) {

          throw new Error("Invalid user ID");

        }

        const data = await getUserById(id);

        if (!cancelled) {

          setUser(data);

        }

      } catch (err: any) {

        if (!cancelled) {

          const detail = err.response?.data?.detail;

          setError(
            typeof detail === "string"
              ? detail
              : err.message || "Failed to load user"
          );

        }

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
  // PASSWORD RESET
  // =====================================

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    if (
      submitting.current ||
      !user ||
      success
    ) {

      return;

    }

    setError("");

    // MINIMUM PASSWORD LENGTH

    if (
      Array.from(password).length < 8 ||
      !password.trim()
    ) {

      setError(
        "Password must contain at least 8 characters"
      );

      return;

    }

    // MAXIMUM PASSWORD LENGTH

    if (
      new TextEncoder().encode(password).length > 72
    ) {

      setError(
        "Password must not exceed 72 bytes"
      );

      return;

    }

    // CONFIRM PASSWORD

    if (password !== confirmPassword) {

      setError("Passwords do not match");

      return;

    }

    // ADMIN CONFIRMATION

    const confirmed = window.confirm(
      `Are you sure you want to reset the password for ${user.name}?`
    );

    if (!confirmed) {

      return;

    }

    try {

      submitting.current = true;

      setSaving(true);

      const response = await resetUserPassword(
        id,
        {
          new_password: password
        }
      );

      setSuccess(
        response.message ||
        "Password reset successfully"
      );

      // CLEAR SENSITIVE INFORMATION

      setPassword("");

      setConfirmPassword("");

      setShowPassword(false);

      setShowConfirmPassword(false);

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

        setError("Failed to reset user password");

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
  // USER NOT FOUND
  // =====================================

  if (!user) {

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
  // PAGE UI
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

        <h1>Reset User Password</h1>

        <p>
          Set a new password for the selected user account
        </p>

      </div>

      <div className="uf-card">

        {/* CARD HEADER */}

        <div className="uf-card-header">

          <div className="uf-header-icon">

            <KeyRound size={26} />

          </div>

          <div>

            <h2>Password Reset</h2>

            <p>Manage user account credentials</p>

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

        {/* SUCCESS MESSAGE */}

        {success && (

          <div className="uf-success" role="status">

            <CheckCircle size={21} />

            <span>{success}</span>

          </div>

        )}

        {/* SELECTED USER DETAILS */}

        <div
          className="uf-account-info"
          style={{
            marginTop: 0,
            marginBottom: 25
          }}
        >

          <strong>Selected User Account</strong>

          <p>

            <strong>Name:</strong> {user.name}

          </p>

          <p>

            <strong>Email:</strong> {user.email}

          </p>

          <p>

            <strong>Role:</strong> {user.role}

          </p>

          <p>

            <strong>Status:</strong>{" "}

            <span
              className={
                user.is_active
                  ? "uf-active-text"
                  : "uf-inactive-text"
              }
            >

              {user.is_active ? "Active" : "Inactive"}

            </span>

          </p>

        </div>

        {!success ? (

          <form onSubmit={handleSubmit}>

            <fieldset
              className="uf-fieldset"
              disabled={saving}
            >

              <div className="uf-form-grid">

                {/* NEW PASSWORD */}

                <div className="uf-form-group">

                  <label htmlFor="new-password">

                    New Password <span>*</span>

                  </label>

                  <div className="uf-input-wrapper">

                    <Lock size={18} />

                    <input
                      id="new-password"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      placeholder="Enter new password"
                      value={password}
                      autoComplete="new-password"
                      required
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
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

                  <label htmlFor="confirm-new-password">

                    Confirm Password <span>*</span>

                  </label>

                  <div className="uf-input-wrapper">

                    <Lock size={18} />

                    <input
                      id="confirm-new-password"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      autoComplete="new-password"
                      required
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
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

              </div>

              {/* SECURITY INFORMATION */}

              <div className="uf-role-info">

                <ShieldCheck size={22} />

                <div>

                  <strong>Password Security</strong>

                  <p>

                    The new password will be securely
                    hashed before being stored in the
                    database. Existing passwords cannot
                    be retrieved or displayed.

                  </p>

                </div>

              </div>

              {/* WARNING MESSAGE */}

              <div className="uf-warning">

                <AlertCircle size={22} />

                <div>

                  <strong>Password Reset Warning</strong>

                  <p>

                    The previous password will no longer
                    work for new login requests.
                    Existing authenticated sessions may
                    remain valid until their tokens expire.

                  </p>

                </div>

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

                      Resetting Password...

                    </>

                  ) : (

                    <>

                      <KeyRound size={18} />

                      Reset Password

                    </>

                  )}

                </button>

              </div>

            </fieldset>

          </form>

        ) : (

          <div className="uf-form-actions">

            <button
              className="uf-submit-btn"
              onClick={() =>
                navigate("/admin/users", {
                  replace: true
                })
              }
            >

              <ArrowLeft size={18} />

              Back to User Management

            </button>

          </div>

        )}

      </div>

    </div>

  );

};

export default ResetUserPassword;