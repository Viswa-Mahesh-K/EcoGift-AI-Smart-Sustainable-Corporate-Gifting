import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const { showToast } = useStore();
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
      const data = await authService.login(form);
      const role = data?.user?.role;
      showToast(`Welcome back, ${data?.user?.name || "Partner"}!`, "success");
      if (role === "ADMIN") {
        navigate("/admin/dashboard");
      } else if (role === "SELLER") {
        navigate("/seller/dashboard");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Check your details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-shell" style={{ display: "grid", placeItems: "center", minHeight: "76vh" }}>
      <style>{`
        .auth-shell {
          width: 100%;
          max-width: 940px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #ffffff;
          border-radius: 28px;
          overflow: hidden;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-lg);
        }

        .auth-visual {
          background: linear-gradient(155deg, #0f172a 0%, #1e1b4b 60%, #2563eb 100%);
          color: #ffffff;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .auth-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 18px;
          margin-top: 20px;
          border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .auth-form-pane {
          padding: 44px 40px;
        }

        .auth-field {
          width: 100%;
          padding: 13px 15px;
          margin: 8px 0 18px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: var(--cream);
          font-size: 14px;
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
            <span className="pill-badge" style={{ background: "rgba(249,115,22,0.25)", color: "#fed7aa", marginBottom: 14 }}>
              ✦ EcoGifts Portal
            </span>
            <h2 style={{ fontSize: 30, marginBottom: 10 }}>
              Curate Memorable Corporate Gifting
            </h2>
            <p style={{ color: "#cbd5e1", lineHeight: 1.65, fontSize: 14.5 }}>
              Sign in to manage custom hampers, download GST quotations, and track bulk orders.
            </p>
          </div>
          <img src="/images/hero-hamper.jpg" alt="EcoGifts luxury box" />
        </div>

        <form className="auth-form-pane" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, marginBottom: 6 }}>Welcome Back</h1>
          <p style={{ color: "var(--text-subtle)", fontSize: 14, marginBottom: 24 }}>
            Sign in to your corporate or admin account.
          </p>

          <label style={{ fontSize: 13, fontWeight: 700 }}>Email Address</label>
          <input
            className="auth-field"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="name@company.com"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 700 }}>Password</label>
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
            className="btn btn-accent"
            style={{ width: "100%", marginBottom: 16 }}
            disabled={loading}
          >
            {loading ? "Signing in..." : "Login →"}
          </button>

          <p style={{ fontSize: 13.5, color: "var(--text-subtle)", textAlign: "center" }}>
            Don&apos;t have an account?{" "}
            <Link to="/register" style={{ color: "var(--electric-blue)", fontWeight: 700 }}>
              Buyer Sign Up
            </Link>{" "}
            ·{" "}
            <Link to="/register/seller" style={{ color: "var(--orange-deep)", fontWeight: 700 }}>
              Sell on EcoGifts
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
