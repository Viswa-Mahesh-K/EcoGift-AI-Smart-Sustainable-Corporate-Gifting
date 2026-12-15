import { Link, NavLink } from "react-router-dom";
import authService from "../services/authService";

const SELLER_NAV = [
  { label: "Dashboard Overview", path: "/seller/dashboard", icon: "📊" },
  { label: "AI Growth Advisor", path: "/seller/growth", icon: "🚀" },
  { label: "My Products", path: "/seller/products", icon: "🌿" },
  { label: "Price Negotiations", path: "/seller/negotiations", icon: "💬" },
  { label: "Quotation Requests", path: "/seller/quotations", icon: "📄" },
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
          background: linear-gradient(170deg, #0B3829 0%, #064B35 100%);
          color: #FFF8F1;
          border: 1px solid rgba(201, 154, 69, 0.35);
          border-radius: 22px;
          padding: 24px 18px;
          position: sticky;
          top: 94px;
          box-shadow: var(--shadow-lg);
        }

        .seller-side-brand {
          padding: 0 10px 18px;
          border-bottom: 1px solid rgba(201, 154, 69, 0.25);
          margin-bottom: 18px;
        }

        .seller-side-brand strong {
          display: block;
          font-family: var(--font-display);
          font-size: 19px;
          color: #FFF8F1;
        }

        .seller-side-brand span {
          font-size: 12px;
          color: #C99A45;
          font-weight: 600;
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
          color: rgba(247, 239, 229, 0.85);
          transition: background 0.2s ease, color 0.2s ease;
        }

        .seller-side-nav a:hover {
          background: rgba(255, 248, 241, 0.1);
          color: #FFF8F1;
        }

        .seller-side-nav a.active {
          background: rgba(201, 154, 69, 0.22);
          border: 1px solid rgba(201, 154, 69, 0.6);
          color: #FFF8F1;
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
          {user?.sellerStatus && (
            <div style={{ marginTop: 8 }}>
              <span
                className="pill-badge"
                style={{
                  fontSize: 10,
                  padding: "3px 9px",
                  background:
                    user.sellerStatus === "APPROVED"
                      ? "rgba(22, 91, 63, 0.25)"
                      : user.sellerStatus === "REJECTED"
                        ? "rgba(155, 44, 44, 0.28)"
                        : "rgba(200, 164, 93, 0.25)",
                  color: "#FAF7F2",
                  borderColor: "rgba(200, 164, 93, 0.45)"
                }}
              >
                Status: {user.sellerStatus}
              </span>
            </div>
          )}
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
