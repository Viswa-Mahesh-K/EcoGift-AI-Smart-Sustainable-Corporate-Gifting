import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useStore();
  const [portalMode, setPortalMode] = useState(
    searchParams.get("role")?.toUpperCase() === "ADMIN" ? "ADMIN" : "STANDARD"
  );
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data =
        portalMode === "ADMIN"
          ? await authService.adminLogin(form)
          : await authService.login(form);
      const role = data?.user?.role;
      window.dispatchEvent(new Event("storage"));
      showToast(`Welcome back, ${data?.user?.name || "Partner"}!`, "success");
      if (role === "ADMIN") {
        navigate("/admin/dashboard");
      } else if (role === "SELLER") {
        navigate("/seller/dashboard");
      } else {
        navigate("/buyer/dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-shell" style={{ display: "grid", placeItems: "center", minHeight: "76vh" }}>
      <style>{`
        .auth-shell {
          width: 100%;
          max-width: 960px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #FFFFFF;
          border-radius: 22px;
          overflow: hidden;
          border: 1px solid #E5DDD0;
          box-shadow: var(--shadow-lg);
        }

        .auth-visual {
          background: linear-gradient(155deg, #102038 0%, #182B49 100%);
          color: #FAF7F2;
          padding: 42px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid rgba(200, 164, 93, 0.38);
        }

        .auth-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 14px;
          margin-top: 20px;
          border: 1px solid rgba(200, 164, 93, 0.45);
        }

        .auth-form-pane {
          padding: 40px;
          background: #FFFDF9;
        }

        .auth-field {
          width: 100%;
          padding: 12px 15px;
          margin: 8px 0 18px;
          border-radius: 10px;
          border: 1px solid #E5DDD0;
          background: #FFFFFF;
          font-size: 14px;
        }

        .auth-field:focus {
          outline: none;
          border-color: #102038;
        }

        @media (max-width: 780px) {
          .auth-shell {
            grid-template-columns: 1fr;
          }
          .auth-visual {
            display: none;
          }
        }
      `}</style>

      <div className="auth-shell">
        <div className="auth-visual">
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
              ✦ Corporate Impressions Portal
            </span>
            <h2 style={{ fontSize: 30, color: "#FAF7F2", marginBottom: 10 }}>
              Thoughtful Gifts. Strong Impressions.
            </h2>
            <p style={{ color: "rgba(243,237,226,0.82)", lineHeight: 1.65, fontSize: 14.5 }}>
              Sign in to compose bespoke corporate hampers, customize 3D gift boxes, generate GST
              quotations, and manage bulk orders.
            </p>
          </div>
          <img src="/images/hero-hamper.jpg" alt="Corporate Impressions luxury hamper" />
        </div>

        <form className="auth-form-pane" onSubmit={handleSubmit}>
          <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
            <button
              type="button"
              className={`btn btn-sm ${portalMode === "STANDARD" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setPortalMode("STANDARD")}
            >
              Buyer / Seller Login
            </button>
            <button
              type="button"
              className={`btn btn-sm ${portalMode === "ADMIN" ? "btn-gold" : "btn-outline"}`}
              onClick={() => setPortalMode("ADMIN")}
            >
              Admin Portal
            </button>
          </div>

          <h1 style={{ fontSize: 30, color: "#102038", marginBottom: 6 }}>
            {portalMode === "ADMIN" ? "Admin Portal Sign In" : "Welcome Back"}
          </h1>
          <p style={{ color: "#6E7480", fontSize: 14, marginBottom: 22 }}>
            {portalMode === "ADMIN"
              ? "Secure administrator authentication for platform governance."
              : "Sign in to access your Corporate Impressions dashboard."}
          </p>

          <label style={{ fontSize: 13, fontWeight: 600, color: "#1B2330" }}>Email Address</label>
          <input
            className="auth-field"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder={portalMode === "ADMIN" ? "admin@ecogifts.com" : "name@company.com"}
            required
          />

          <label style={{ fontSize: 13, fontWeight: 600, color: "#1B2330" }}>Password</label>
          <input
            className="auth-field"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Enter your password"
            required
          />

          {error && <div className="alert-banner alert-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginBottom: 16 }}
            disabled={loading}
          >
            {loading ? "Signing in..." : portalMode === "ADMIN" ? "Sign In as Admin →" : "Sign In →"}
          </button>

          <p style={{ fontSize: 13.5, color: "#6E7480", textAlign: "center" }}>
            New to Corporate Impressions?{" "}
            <Link to="/register" style={{ color: "#102038", fontWeight: 700 }}>
              Buyer Register
            </Link>{" "}
            ·{" "}
            <Link to="/register/seller" style={{ color: "#9E7B3B", fontWeight: 700 }}>
              Seller Register
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
