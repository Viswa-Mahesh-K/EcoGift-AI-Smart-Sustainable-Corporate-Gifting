import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

export default function AdminRegister() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [form, setForm] = useState({
    name: "",
    email: "admin@ecogifts.com",
    setupKey: "",
    password: "",
    confirmPassword: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    setLoading(true);
    try {
      await authService.setupAdmin({
        name: form.name.trim(),
        email: form.email.trim(),
        setupKey: form.setupKey.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword
      });
      window.dispatchEvent(new Event("storage"));
      showToast("Administrator setup verified. Redirecting to governance console.", "success");
      navigate("/admin/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Administrator registration is protected. Verify setup authorization or sign in with an existing administrator account."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-shell" style={{ display: "grid", placeItems: "center", minHeight: "76vh" }}>
      <style>{`
        .admin-reg-shell {
          width: 100%;
          max-width: 960px;
          display: grid;
          grid-template-columns: 1fr 1.05fr;
          background: #FFFFFF;
          border-radius: 22px;
          overflow: hidden;
          border: 1px solid #E5DDD0;
          box-shadow: var(--shadow-lg);
        }
        .admin-reg-visual {
          background: linear-gradient(155deg, #102038 0%, #182B49 100%);
          color: #FAF7F2;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid rgba(200, 164, 93, 0.38);
        }
        .admin-reg-pane {
          padding: 36px 40px;
          background: #FFFDF9;
        }
        .admin-reg-field {
          width: 100%;
          padding: 11px 14px;
          margin: 6px 0 14px;
          border-radius: 10px;
          border: 1px solid #E5DDD0;
          background: #FFFFFF;
          font-size: 14px;
          color: #1B2330;
        }
        .admin-reg-field:focus {
          outline: none;
          border-color: #102038;
        }
        @media (max-width: 820px) {
          .admin-reg-shell { grid-template-columns: 1fr; }
          .admin-reg-visual { display: none; }
          .admin-reg-pane { padding: 28px 24px; }
        }
      `}</style>

      <div className="admin-reg-shell">
        <div className="admin-reg-visual">
          <div>
            <span
              className="pill-badge"
              style={{
                background: "rgba(255,253,249,0.1)",
                borderColor: "rgba(200,164,93,0.55)",
                color: "#C8A45D",
                marginBottom: 14
              }}
            >
              ✦ Platform Governance Setup
            </span>
            <h2 style={{ fontSize: 30, color: "#FAF7F2", marginBottom: 12 }}>
              Administrator Registration
            </h2>
            <p style={{ color: "rgba(243,237,226,0.82)", lineHeight: 1.68, fontSize: 14.5 }}>
              Initialize or authorize a platform administrator account for catalogue governance,
              order monitoring, inventory oversight, and enterprise analytics.
            </p>
          </div>

          <div
            style={{
              background: "rgba(255,253,249,0.06)",
              border: "1px solid rgba(200,164,93,0.35)",
              borderRadius: 14,
              padding: 16,
              fontSize: 13,
              lineHeight: 1.6,
              color: "rgba(250,247,242,0.86)"
            }}
          >
            <strong style={{ color: "#C8A45D", display: "block", marginBottom: 4 }}>
              Protected Authorization
            </strong>
            Administrator creation requires valid server-side authorization. Public unrestricted
            administrator registration is disabled once platform governance is initialized.
          </div>
        </div>

        <form className="admin-reg-pane" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, color: "#102038", marginBottom: 6 }}>
            Admin Registration
          </h1>
          <p style={{ color: "#6E7480", fontSize: 13.8, marginBottom: 20 }}>
            Register a verified administrator using your authorized governance email and setup key.
          </p>

          <label style={{ fontSize: 13, fontWeight: 600, color: "#1B2330" }}>
            Administrator Full Name
          </label>
          <input
            className="admin-reg-field"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            placeholder="Platform Administrator"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 600, color: "#1B2330" }}>
            Administrator Email
          </label>
          <input
            className="admin-reg-field"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="admin@ecogifts.com"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 600, color: "#1B2330" }}>
            Authorization Setup Key
          </label>
          <input
            className="admin-reg-field"
            name="setupKey"
            type="password"
            value={form.setupKey}
            onChange={handleChange}
            placeholder="Required when setup authorization key is active"
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#1B2330" }}>Password</label>
              <input
                className="admin-reg-field"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                required
              />
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#1B2330" }}>
                Confirm Password
              </label>
              <input
                className="admin-reg-field"
                name="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                required
              />
            </div>
          </div>

          {error && (
            <div className="alert-banner alert-error" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginBottom: 14 }}
            disabled={loading}
          >
            {loading ? "Verifying Setup..." : "Complete Admin Registration →"}
          </button>

          <p style={{ fontSize: 13.5, color: "#6E7480", textAlign: "center", margin: 0 }}>
            Already an authorized administrator?{" "}
            <Link to="/login" style={{ color: "#102038", fontWeight: 700 }}>
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
