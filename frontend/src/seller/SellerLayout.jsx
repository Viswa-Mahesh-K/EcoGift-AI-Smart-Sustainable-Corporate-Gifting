import { Link, NavLink } from "react-router-dom";
import authService from "../services/authService";

const SELLER_NAV = [
  { label: "Dashboard Overview", path: "/seller/dashboard", icon: "📊" },
  { label: "AI Growth Advisor", path: "/seller/growth", icon: "🚀" },
  { label: "My Products", path: "/seller/products", icon: "🌿" },
  { label: "Price Negotiations", path: "/seller/negotiations", icon: "💬" },
  { label: "Seller Orders", path: "/seller/orders", icon: "📦" },
  { label: "Return Requests", path: "/seller/returns", icon: "↩️" },
  { label: "Earnings & Payouts", path: "/seller/earnings", icon: "💰" },
  { label: "Seller Profile", path: "/seller/profile", icon: "🏪" }
];

export default function SellerLayout({ title, subtitle, actions = null, children }) {
  const user = authService.getCurrentUser();

  return (
    <div className="seller-shell">
      <style>{`
        .seller-shell {
          max-width: 1380px;
          margin: 0 auto;
          padding: 28px 4% 64px;
          display: grid;
          grid-template-columns: 255px 1fr;
          gap: 24px;
          align-items: start;
          animation: pageFadeIn 0.35s ease-out both;
        }

        .seller-sidebar {
          background: linear-gradient(165deg, #0f172a 0%, #1e1b4b 100%);
          color: #ffffff;
          border-radius: 24px;
          padding: 24px 18px;
          position: sticky;
          top: 94px;
          box-shadow: var(--shadow-lg);
        }

        .seller-side-brand {
          padding: 0 10px 18px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.12);
          margin-bottom: 18px;
        }

        .seller-side-brand strong {
          display: block;
          font-family: var(--font-display);
          font-size: 18px;
        }

        .seller-side-brand span {
          font-size: 12px;
          color: #cbd5e1;
        }

        .seller-side-nav {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .seller-side-nav a {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 14px;
          border-radius: 12px;
          text-decoration: none;
          font-size: 13.5px;
          font-weight: 600;
          color: #cbd5e1;
          transition: background 0.2s ease, color 0.2s ease;
        }

        .seller-side-nav a:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
        }

        .seller-side-nav a.active {
          background: linear-gradient(135deg, #f97316, #2563eb);
          color: #ffffff;
          box-shadow: 0 8px 18px rgba(249, 115, 22, 0.32);
        }

        .seller-main {
          min-width: 0;
        }

        .seller-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 24px;
        }

        @media (max-width: 980px) {
          .seller-shell {
            grid-template-columns: 1fr;
          }
          .seller-sidebar {
            position: static;
          }
          .seller-side-nav {
            flex-direction: row;
            flex-wrap: wrap;
          }
        }
      `}</style>

      <aside className="seller-sidebar">
        <div className="seller-side-brand">
          <strong>{user?.businessName || "Seller Studio"}</strong>
          <span>{user?.name || "Vendor Partner"}</span>
        </div>

        <nav className="seller-side-nav">
          {SELLER_NAV.map((item) => (
            <NavLink key={item.path} to={item.path}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid rgba(255,255,255,0.12)" }}>
          <Link
            to="/products"
            style={{
              display: "block",
              textAlign: "center",
              padding: "10px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none"
            }}
          >
            View Live Storefront →
          </Link>
        </div>
      </aside>

      <section className="seller-main">
        <div className="seller-top-bar">
          <div>
            <h1 style={{ fontSize: 30, marginBottom: 4 }}>{title}</h1>
            {subtitle && <p style={{ color: "var(--text-subtle)", fontSize: 14.5 }}>{subtitle}</p>}
          </div>
          {actions && <div>{actions}</div>}
        </div>
        {children}
      </section>
    </div>
  );
}
