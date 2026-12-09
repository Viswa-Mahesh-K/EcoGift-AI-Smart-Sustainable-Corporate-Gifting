import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

export default function Register() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    companyName: ""
  });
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
      await authService.register(form);
      showToast("Account created! Sign in to start gifting.", "success");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-shell" style={{ display: "grid", placeItems: "center", minHeight: "76vh" }}>
      <style>{`
        .reg-shell {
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

        .reg-visual {
          background: linear-gradient(155deg, #1e1b4b 0%, #312e81 55%, #f97316 140%);
          color: #ffffff;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .reg-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 18px;
          margin-top: 20px;
          border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .reg-form-pane {
          padding: 38px 40px;
        }

        .reg-field {
          width: 100%;
          padding: 12px 14px;
          margin: 6px 0 14px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: var(--cream);
          font-size: 14px;
        }

        @media (max-width: 780px) {
          .reg-shell {
            grid-template-columns: 1fr;
          }
          .reg-visual {
            display: none;
          }
        }
      `}</style>

      <div className="reg-shell">
        <div className="reg-visual">
          <div>
            <span className="pill-badge" style={{ background: "rgba(255,255,255,0.2)", color: "#fff", marginBottom: 14 }}>
              Corporate Onboarding
            </span>
            <h2 style={{ fontSize: 30, marginBottom: 10 }}>
              Launch Your Branded Sustainable Gifting
            </h2>
            <p style={{ color: "#e0e7ff", lineHeight: 1.65, fontSize: 14.5 }}>
              Unlock AI gift curation, custom hamper boxes, instant PDF quotes, and bulk order
              tracking for your company.
            </p>
          </div>
          <img src="/images/beauty-wellness.jpg" alt="Sustainable corporate gifting" />
        </div>

        <form className="reg-form-pane" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, marginBottom: 6 }}>Create Account</h1>
          <p style={{ color: "var(--text-subtle)", fontSize: 14, marginBottom: 20 }}>
            Set up your corporate buyer profile in seconds.
          </p>

          <label style={{ fontSize: 13, fontWeight: 700 }}>Full Name</label>
          <input
            className="reg-field"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Aarav Mehta"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 700 }}>Company Name</label>
          <input
            className="reg-field"
            name="companyName"
            value={form.companyName}
            onChange={handleChange}
            placeholder="EcoCorp Solutions Pvt Ltd"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 700 }}>Work Email</label>
          <input
            className="reg-field"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@company.com"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 700 }}>Password (min 6 chars)</label>
          <input
            className="reg-field"
            name="password"
            type="password"
            minLength="6"
            value={form.password}
            onChange={handleChange}
            placeholder="Create a strong password"
            required
          />

          {error && <div className="alert-banner alert-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginBottom: 14 }}
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create Corporate Account →"}
          </button>

          <p style={{ fontSize: 13.5, color: "var(--text-subtle)", textAlign: "center" }}>
            Already registered?{" "}
            <Link to="/login" style={{ color: "var(--orange-deep)", fontWeight: 700 }}>
              Sign In
            </Link>{" "}
            ·{" "}
            <Link to="/register/seller" style={{ color: "var(--electric-blue)", fontWeight: 700 }}>
              Become a Seller
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
