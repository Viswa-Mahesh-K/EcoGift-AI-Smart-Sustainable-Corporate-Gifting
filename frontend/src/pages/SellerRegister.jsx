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
          background: #FFFFFF;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid #EADBC8;
          box-shadow: var(--shadow-lg);
        }

        .seller-reg-visual {
          background: linear-gradient(155deg, #0B3829 0%, #064B35 100%);
          color: #FFF8F1;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid rgba(201, 154, 69, 0.35);
        }

        .seller-reg-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 16px;
          margin-top: 20px;
          border: 1px solid rgba(201, 154, 69, 0.45);
        }

        .seller-reg-form {
          padding: 36px 40px;
          background: #FFF8F1;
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
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #FFFFFF;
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
              style={{ background: "rgba(255,248,241,0.1)", borderColor: "rgba(201,154,69,0.5)", color: "#C99A45", marginBottom: 14 }}
            >
              Partner Atelier Onboarding
            </span>
            <h2 style={{ fontSize: 30, color: "#FFF8F1", marginBottom: 12 }}>
              Showcase Fine Gifts to Discerning Buyers
            </h2>
            <p style={{ color: "rgba(247,239,229,0.8)", lineHeight: 1.65, fontSize: 14.5 }}>
              List handcrafted products, pass curated approval, fulfill bespoke customized orders, and track earnings transparently.
            </p>
          </div>
          <img src="/images/packaging-tote.jpg" alt="Artisan luxury seller goods" />
        </div>

        <form className="seller-reg-form" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, color: "#064B35", marginBottom: 6 }}>Register as Seller</h1>
          <p style={{ color: "#6e6a63", fontSize: 14, marginBottom: 18 }}>
            Create your GoldenGifts vendor storefront account.
          </p>

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Full Name</label>
              <input
                className="seller-reg-field"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Mahesh V"
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Business / Brand Name</label>
              <input
                className="seller-reg-field"
                name="businessName"
                value={form.businessName}
                onChange={handleChange}
                placeholder="Artisan Studio"
                required
              />
            </div>
          </div>

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Business Email</label>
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
              <label style={{ fontSize: 13, fontWeight: 600 }}>Phone</label>
              <input
                className="seller-reg-field"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
              />
            </div>
          </div>

          <label style={{ fontSize: 13, fontWeight: 600 }}>GSTIN (Optional)</label>
          <input
            className="seller-reg-field"
            name="gstin"
            value={form.gstin}
            onChange={handleChange}
            placeholder="29ABCDE1234F1Z5"
          />

          <label style={{ fontSize: 13, fontWeight: 600 }}>Password (min 6 chars)</label>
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
            className="btn btn-primary"
            style={{ width: "100%", marginBottom: 14 }}
            disabled={loading}
          >
            {loading ? "Submitting registration..." : "Create Seller Account →"}
          </button>

          <p style={{ fontSize: 13.5, color: "#6e6a63", textAlign: "center" }}>
            Looking to buy luxury gifts?{" "}
            <Link to="/register" style={{ color: "#064B35", fontWeight: 700 }}>
              Buyer Register
            </Link>{" "}
            ·{" "}
            <Link to="/login" style={{ color: "#C99A45", fontWeight: 700 }}>
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
