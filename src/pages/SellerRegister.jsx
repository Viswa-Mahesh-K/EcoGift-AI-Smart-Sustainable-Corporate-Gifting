import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

export default function SellerRegister() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [form, setForm] = useState({
    name: "",
    businessName: "",
    email: "",
    phone: "",
    gstin: "",
    password: ""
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
      await authService.registerSeller(form);
      showToast("Seller account created! Sign in to manage your products.", "success");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Seller registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-shell" style={{ display: "grid", placeItems: "center", minHeight: "76vh" }}>
      <style>{`
        .seller-reg-shell {
          width: 100%;
          max-width: 960px;
          display: grid;
          grid-template-columns: 1fr 1.15fr;
          background: #ffffff;
          border-radius: 28px;
          overflow: hidden;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-lg);
        }

        .seller-reg-visual {
          background: linear-gradient(155deg, #0f172a 0%, #1e1b4b 55%, #f97316 140%);
          color: #ffffff;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .seller-reg-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 18px;
          margin-top: 20px;
          border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .seller-reg-form {
          padding: 36px 40px;
        }

        .seller-reg-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .seller-reg-field {
          width: 100%;
          padding: 11px 14px;
          margin: 5px 0 12px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: var(--cream);
          font-size: 14px;
        }

        @media (max-width: 820px) {
          .seller-reg-shell {
            grid-template-columns: 1fr;
          }
          .seller-reg-visual {
            display: none;
          }
          .seller-reg-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="seller-reg-shell">
        <div className="seller-reg-visual">
          <div>
            <span
              className="pill-badge"
              style={{ background: "rgba(249,115,22,0.28)", color: "#fed7aa", marginBottom: 14 }}
            >
              Seller Partner Onboarding
            </span>
            <h2 style={{ fontSize: 30, marginBottom: 12 }}>
              Sell Sustainable Products to Corporate Buyers
            </h2>
            <p style={{ color: "#e0e7ff", lineHeight: 1.65, fontSize: 14.5 }}>
              List your eco-friendly products, pass quick admin quality approval, track bulk B2B
              orders, and manage payouts transparently.
            </p>
          </div>
          <img src="/images/jute-tote.jpg" alt="Artisan sustainable seller goods" />
        </div>

        <form className="seller-reg-form" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, marginBottom: 6 }}>Register as Seller</h1>
          <p style={{ color: "var(--text-subtle)", fontSize: 14, marginBottom: 18 }}>
            Create your vendor storefront account.
          </p>

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Full Name</label>
              <input
                className="seller-reg-field"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Priya Sharma"
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Business / Brand Name</label>
              <input
                className="seller-reg-field"
                name="businessName"
                value={form.businessName}
                onChange={handleChange}
                placeholder="GreenCraft Studio"
                required
              />
            </div>
          </div>

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Business Email</label>
              <input
                className="seller-reg-field"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="seller@brand.com"
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Phone</label>
              <input
                className="seller-reg-field"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
              />
            </div>
          </div>

          <label style={{ fontSize: 13, fontWeight: 700 }}>GSTIN (Optional)</label>
          <input
            className="seller-reg-field"
            name="gstin"
            value={form.gstin}
            onChange={handleChange}
            placeholder="29ABCDE1234F1Z5"
          />

          <label style={{ fontSize: 13, fontWeight: 700 }}>Password (min 6 chars)</label>
          <input
            className="seller-reg-field"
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
            className="btn btn-accent"
            style={{ width: "100%", marginBottom: 14 }}
            disabled={loading}
          >
            {loading ? "Submitting registration..." : "Create Seller Account →"}
          </button>

          <p style={{ fontSize: 13.5, color: "var(--text-subtle)", textAlign: "center" }}>
            Looking to buy corporate gifts?{" "}
            <Link to="/register" style={{ color: "var(--electric-blue)", fontWeight: 700 }}>
              Buyer Register
            </Link>{" "}
            ·{" "}
            <Link to="/login" style={{ color: "var(--orange-deep)", fontWeight: 700 }}>
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
