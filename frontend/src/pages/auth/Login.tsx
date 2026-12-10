
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Users,
} from "lucide-react";

import api from "../../api/axios";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const token = response.data.access_token;
      const user = response.data.user;

      if (
        typeof token !== "string" ||
        !token.trim()
      ) {
        throw new Error("Login response did not contain a valid token");
      }

      if (!user || typeof user.role !== "string") {
        throw new Error("Login response did not contain a user role");
      }

      const dashboardRoutes: Record<string, string> = {
        ADMIN: "/admin/dashboard",
        HR: "/hr/dashboard",
        EMPLOYEE: "/employee/dashboard",
      };

      const dashboardPath = dashboardRoutes[user.role];

      if (!dashboardPath) {
        throw new Error("Unsupported user role");
      }

      // Store authentication data for this browser tab.
      sessionStorage.setItem("access_token", token);
      sessionStorage.setItem("user", JSON.stringify(user));

      setSuccess("Login successful!");
      setPassword("");

      // Navigate to the dashboard for the user's role.
      navigate(dashboardPath, { replace: true });

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;

        setError(
          typeof detail === "string"
            ? detail
            : "Login failed. Please check your credentials."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to complete login.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-brand">
          <div className="login-logo">
            <Users size={32} />
          </div>

          <h1>HR Management System</h1>
          <p>Manage your workforce with confidence</p>
        </div>

        <div className="login-heading">
          <h2>Welcome back</h2>
          <p>Sign in to access your dashboard</p>
        </div>

        <form onSubmit={handleSubmit}>

          <label htmlFor="email">
            Email Address
          </label>

          <div className="login-input">
            <Mail size={19} />

            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <label htmlFor="password">
            Password
          </label>

          <div className="login-input">
            <Lock size={19} />

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
            >
              {showPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          {error && (
            <p style={{ color: "#dc2626", fontSize: 14 }}>
              {error}
            </p>
          )}

          {success && (
            <p style={{ color: "#16a34a", fontSize: 14 }}>
              {success}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>

        </form>

        <p className="login-footer">
          © 2026 HR Management System
        </p>

      </div>
    </div>
  );
}
