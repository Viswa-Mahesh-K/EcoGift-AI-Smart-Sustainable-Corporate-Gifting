import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

export default function Register() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [form, setForm] = useState({
    name: "",
    companyName: "",
    email: "",
    phone: "",
    companyAddress: "",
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

    if (form.password !== form.confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    setLoading(true);
    try {
      await authService.register(form);
      showToast("Corporate buyer account created! Please sign in to access your dashboard.", "success");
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
          max-width: 1020px;
          display: grid;
          grid-template-columns: 0.92fr 1.15fr;
          background: #FFFFFF;
          border-radius: 22px;
          overflow: hidden;
          border: 1px solid #E5DDD0;
          box-shadow: var(--shadow-lg);
        }

        .reg-visual {
          background: linear-gradient(155deg, #102038 0%, #182B49 100%);
          color: #FAF7F2;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid rgba(200, 164, 93, 0.38);
        }

        .reg-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 14px;
          margin-top: 20px;
          border: 1px solid rgba(200, 164, 93, 0.45);
        }

        .reg-form-pane {
          padding: 36px 40px;
          background: #FFFDF9;
        }

        .reg-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .reg-field {
          width: 100%;
          padding: 11px 14px;
          margin: 5px 0 12px;
          border-radius: 10px;
          border: 1px solid #E5DDD0;
          background: #FFFFFF;
          font-size: 14px;
        }

        @media (max-width: 820px) {
          .reg-shell {
            grid-template-columns: 1fr;
          }
          .reg-visual {
            display: none;
          }
          .reg-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="reg-shell">
        <div className="reg-visual">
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
              Corporate Buyer Registration
            </span>
            <h2 style={{ fontSize: 30, color: "#FAF7F2", marginBottom: 10 }}>
              Launch Your Corporate Gifting Account
            </h2>
            <p style={{ color: "rgba(243,237,226,0.82)", lineHeight: 1.65, fontSize: 14.5 }}>
              Access AI gift curation, custom corporate hampers, automated GST quotations, bulk order
              tracking, and interactive 3D unboxing.
            </p>
          </div>
          <img src="/images/beauty-wellness.jpg" alt="Corporate Impressions luxury gifting" />
        </div>

        <form className="reg-form-pane" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, color: "#102038", marginBottom: 6 }}>Buyer Registration</h1>
          <p style={{ color: "#6E7480", fontSize: 14, marginBottom: 18 }}>
            Create your corporate buyer profile to manage hampers, quotations, and bulk orders.
          </p>

          <div className="reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Full Name *</label>
              <input
                className="reg-field"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Aarav Mehta"
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Company Name *</label>
              <input
                className="reg-field"
                name="companyName"
                value={form.companyName}
                onChange={handleChange}
                placeholder="Acme Solutions Pvt Ltd"
                required
              />
            </div>
          </div>

          <div className="reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Corporate Email *</label>
              <input
                className="reg-field"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@company.com"
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Phone Number *</label>
              <input
                className="reg-field"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                required
              />
            </div>
          </div>

          <label style={{ fontSize: 13, fontWeight: 600 }}>Company Address *</label>
          <textarea
            className="reg-field"
            name="companyAddress"
            rows={2}
            value={form.companyAddress}
            onChange={handleChange}
            placeholder="Building, street, city, state, pincode..."
            required
          />

          <div className="reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Password (min 6 chars) *</label>
              <input
                className="reg-field"
                name="password"
                type="password"
                minLength="6"
                value={form.password}
                onChange={handleChange}
                placeholder="Create password"
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Confirm Password *</label>
              <input
                className="reg-field"
                name="confirmPassword"
                type="password"
                minLength="6"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                required
              />
            </div>
          </div>

          {error && <div className="alert-banner alert-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", marginBottom: 14 }}
            disabled={loading}
          >
            {loading ? "Creating Buyer Account..." : "Register as Corporate Buyer →"}
          </button>

          <p style={{ fontSize: 13.5, color: "#6E7480", textAlign: "center" }}>
            Already registered?{" "}
            <Link to="/login" style={{ color: "#102038", fontWeight: 700 }}>
              Sign In
            </Link>{" "}
            ·{" "}
            <Link to="/register/seller" style={{ color: "#9E7B3B", fontWeight: 700 }}>
              Seller Registration
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
