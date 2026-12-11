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
          max-width: 960px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #FFFFFF;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid #EADBC8;
          box-shadow: var(--shadow-lg);
        }

        .reg-visual {
          background: linear-gradient(155deg, #0B3829 0%, #064B35 100%);
          color: #FFF8F1;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid rgba(201, 154, 69, 0.35);
        }

        .reg-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 16px;
          margin-top: 20px;
          border: 1px solid rgba(201, 154, 69, 0.45);
        }

        .reg-form-pane {
          padding: 38px 40px;
          background: #FFF8F1;
        }

        .reg-field {
          width: 100%;
          padding: 12px 14px;
          margin: 6px 0 14px;
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #FFFFFF;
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
            <span className="pill-badge" style={{ background: "rgba(255,248,241,0.1)", borderColor: "rgba(201,154,69,0.5)", color: "#C99A45", marginBottom: 14 }}>
              Client Atelier Onboarding
            </span>
            <h2 style={{ fontSize: 30, color: "#FFF8F1", marginBottom: 10 }}>
              Launch Your Bespoke Gifting Account
            </h2>
            <p style={{ color: "rgba(247,239,229,0.8)", lineHeight: 1.65, fontSize: 14.5 }}>
              Unlock AI gift curation, silk-ribboned custom hampers, instant GST quotes, and interactive 3D unboxing.
            </p>
          </div>
          <img src="/images/beauty-wellness.jpg" alt="GoldenGifts luxury gifting" />
        </div>

        <form className="reg-form-pane" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, color: "#064B35", marginBottom: 6 }}>Create Account</h1>
          <p style={{ color: "#6e6a63", fontSize: 14, marginBottom: 20 }}>
            Set up your personal or corporate buyer profile in seconds.
          </p>

          <label style={{ fontSize: 13, fontWeight: 600 }}>Full Name</label>
          <input
            className="reg-field"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Aarav Mehta"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 600 }}>Company / Organization</label>
          <input
            className="reg-field"
            name="companyName"
            value={form.companyName}
            onChange={handleChange}
            placeholder="GoldenGifts Partner Pvt Ltd"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 600 }}>Email Address</label>
          <input
            className="reg-field"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@company.com"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 600 }}>Password (min 6 chars)</label>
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
            {loading ? "Creating account..." : "Create Account →"}
          </button>

          <p style={{ fontSize: 13.5, color: "#6e6a63", textAlign: "center" }}>
            Already registered?{" "}
            <Link to="/login" style={{ color: "#064B35", fontWeight: 700 }}>
              Sign In
            </Link>{" "}
            ·{" "}
            <Link to="/register/seller" style={{ color: "#C99A45", fontWeight: 700 }}>
              Become a Seller
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
