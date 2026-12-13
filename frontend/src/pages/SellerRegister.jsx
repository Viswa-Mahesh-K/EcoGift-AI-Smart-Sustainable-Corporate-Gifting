import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

const SELLER_CATEGORIES = [
  "Eco Deskware",
  "Reusable Drinkware",
  "Gift Hampers",
  "Organic Wellness",
  "Beauty & Wellness",
  "Artisan Packaging",
  "Home Products",
  "Electronics",
  "Accessories",
  "Watches",
  "Fashion"
];

export default function SellerRegister() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [form, setForm] = useState({
    name: "",
    businessName: "",
    email: "",
    phone: "",
    businessAddress: "",
    productCategory: "Eco Deskware",
    gstin: "",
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
      await authService.registerSeller(form);
      showToast(
        "Seller application submitted! Pending admin approval before products go live.",
        "success"
      );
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
          max-width: 1020px;
          display: grid;
          grid-template-columns: 0.92fr 1.18fr;
          background: #FFFFFF;
          border-radius: 22px;
          overflow: hidden;
          border: 1px solid #E5DDD0;
          box-shadow: var(--shadow-lg);
        }

        .seller-reg-visual {
          background: linear-gradient(155deg, #102038 0%, #182B49 100%);
          color: #FAF7F2;
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid rgba(200, 164, 93, 0.38);
        }

        .seller-reg-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 14px;
          margin-top: 20px;
          border: 1px solid rgba(200, 164, 93, 0.45);
        }

        .seller-reg-form {
          padding: 34px 40px;
          background: #FFFDF9;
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
          border: 1px solid #E5DDD0;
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
              style={{
                background: "rgba(255,253,249,0.1)",
                borderColor: "rgba(200,164,93,0.55)",
                color: "#C8A45D",
                marginBottom: 14
              }}
            >
              Partner Vendor Portal
            </span>
            <h2 style={{ fontSize: 30, color: "#FAF7F2", marginBottom: 12 }}>
              Showcase Fine Sustainable Gifts to Corporate Buyers
            </h2>
            <p style={{ color: "rgba(243,237,226,0.82)", lineHeight: 1.65, fontSize: 14.5 }}>
              Register your business to submit eco-friendly products. All seller accounts and
              listings undergo admin verification before storefront publication.
            </p>
          </div>
          <img src="/images/packaging-tote.jpg" alt="Artisan luxury seller goods" />
        </div>

        <form className="seller-reg-form" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 28, color: "#102038", marginBottom: 6 }}>Seller Registration</h1>
          <p style={{ color: "#6E7480", fontSize: 14, marginBottom: 16 }}>
            Apply as a Corporate Impressions vendor partner (pending admin approval).
          </p>

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Seller Name *</label>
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
              <label style={{ fontSize: 13, fontWeight: 600 }}>Business / Company Name *</label>
              <input
                className="seller-reg-field"
                name="businessName"
                value={form.businessName}
                onChange={handleChange}
                placeholder="Artisan Eco Studio"
                required
              />
            </div>
          </div>

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Business Email *</label>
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
              <label style={{ fontSize: 13, fontWeight: 600 }}>Phone Number *</label>
              <input
                className="seller-reg-field"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
                required
              />
            </div>
          </div>

          <label style={{ fontSize: 13, fontWeight: 600 }}>Business Address *</label>
          <textarea
            className="seller-reg-field"
            name="businessAddress"
            rows={2}
            value={form.businessAddress}
            onChange={handleChange}
            placeholder="Registered studio/warehouse street, city, state, pincode..."
            required
          />

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Primary Product Category *</label>
              <select
                className="seller-reg-field"
                name="productCategory"
                value={form.productCategory}
                onChange={handleChange}
                required
              >
                {SELLER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>GSTIN (Optional)</label>
              <input
                className="seller-reg-field"
                name="gstin"
                value={form.gstin}
                onChange={handleChange}
                placeholder="29ABCDE1234F1Z5"
              />
            </div>
          </div>

          <div className="seller-reg-grid">
            <div>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Password (min 6 chars) *</label>
              <input
                className="seller-reg-field"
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
                className="seller-reg-field"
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
            {loading ? "Submitting Application..." : "Submit Seller Registration →"}
          </button>

          <p style={{ fontSize: 13.5, color: "#6E7480", textAlign: "center" }}>
            Looking to buy corporate gifts?{" "}
            <Link to="/register" style={{ color: "#102038", fontWeight: 700 }}>
              Buyer Registration
            </Link>{" "}
            ·{" "}
            <Link to="/login" style={{ color: "#9E7B3B", fontWeight: 700 }}>
              Sign In
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
