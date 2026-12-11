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
          max-width: 960px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #FFFFFF;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid #EADBC8;
          box-shadow: var(--shadow-lg);
        }

        .auth-visual {
          background: linear-gradient(155deg, #0B3829 0%, #064B35 100%);
          color: #FFF8F1;
          padding: 42px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid rgba(201, 154, 69, 0.35);
        }

        .auth-visual img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 16px;
          margin-top: 20px;
          border: 1px solid rgba(201, 154, 69, 0.45);
        }

        .auth-form-pane {
          padding: 44px 40px;
          background: #FFF8F1;
        }

        .auth-field {
          width: 100%;
          padding: 12px 15px;
          margin: 8px 0 18px;
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #FFFFFF;
          font-size: 14px;
        }

        .auth-field:focus {
          outline: none;
          border-color: #064B35;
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
            <span className="pill-badge" style={{ background: "rgba(255,248,241,0.1)", borderColor: "rgba(201,154,69,0.5)", color: "#C99A45", marginBottom: 14 }}>
              ✦ GoldenGifts Portal
            </span>
            <h2 style={{ fontSize: 30, color: "#FFF8F1", marginBottom: 10 }}>
              Curate Memorable Luxury Gifting
            </h2>
            <p style={{ color: "rgba(247,239,229,0.8)", lineHeight: 1.65, fontSize: 14.5 }}>
              Sign in to compose bespoke hampers, customize 3D gift boxes, and manage corporate orders effortlessly.
            </p>
          </div>
          <img src="/images/hero-hamper.jpg" alt="GoldenGifts luxury box" />
        </div>

        <form className="auth-form-pane" onSubmit={handleSubmit}>
          <h1 style={{ fontSize: 30, color: "#064B35", marginBottom: 6 }}>Welcome Back</h1>
          <p style={{ color: "#6e6a63", fontSize: 14, marginBottom: 24 }}>
            Sign in to your buyer, seller, or admin account.
          </p>

          <label style={{ fontSize: 13, fontWeight: 600, color: "#252525" }}>Email Address</label>
          <input
            className="auth-field"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="name@company.com"
            required
          />

          <label style={{ fontSize: 13, fontWeight: 600, color: "#252525" }}>Password</label>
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
            {loading ? "Signing in..." : "Sign In →"}
          </button>

          <p style={{ fontSize: 13.5, color: "#6e6a63", textAlign: "center" }}>
            Don&apos;t have an account?{" "}
            <Link to="/register" style={{ color: "#064B35", fontWeight: 700 }}>
              Buyer Sign Up
            </Link>{" "}
            ·{" "}
            <Link to="/register/seller" style={{ color: "#C99A45", fontWeight: 700 }}>
              Sell on GoldenGifts
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
