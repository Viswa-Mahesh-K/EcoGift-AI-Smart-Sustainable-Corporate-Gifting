import { Link, NavLink } from "react-router-dom";

const ADMIN_NAV = [
  { label: "Overview & Analytics", path: "/admin/dashboard", icon: "📊" },
  { label: "Manage Users", path: "/admin/users", icon: "👥" },
  { label: "Approvals Queue", path: "/admin/approvals", icon: "🛡️" },
  { label: "Categories", path: "/admin/categories", icon: "🏷️" },
  { label: "Manage Products", path: "/admin/products", icon: "🌿" },
  { label: "Manage Orders", path: "/admin/orders", icon: "📦" },
  { label: "Returns & Refunds", path: "/admin/returns", icon: "↩️" },
  { label: "Payments & Refunds", path: "/admin/payments", icon: "💳" },
  { label: "Earnings & Payouts", path: "/admin/payouts", icon: "💰" },
  { label: "AI Monitoring", path: "/admin/ai-monitor", icon: "🤖" },
  { label: "Quotations", path: "/admin/quotations", icon: "📄" }
];

export default function AdminLayout({ title, subtitle, actions = null, children }) {
  return (
    <div className="admin-shell">
      <style>{`
        .admin-shell {
          max-width: 1380px;
          margin: 0 auto;
          padding: 28px 4% 64px;
          display: grid;
          grid-template-columns: 250px 1fr;
          gap: 24px;
          align-items: start;
          animation: pageFadeIn 0.35s ease-out both;
        }

        .admin-sidebar {
          background: linear-gradient(170deg, #0B3829 0%, #064B35 100%);
          color: #FFF8F1;
          border: 1px solid rgba(201, 154, 69, 0.35);
          border-radius: 22px;
          padding: 24px 18px;
          position: sticky;
          top: 94px;
          box-shadow: var(--shadow-lg);
        }

        .admin-side-brand {
          padding: 0 10px 18px;
          border-bottom: 1px solid rgba(201, 154, 69, 0.25);
          margin-bottom: 18px;
        }

        .admin-side-brand strong {
          display: block;
          font-family: var(--font-display);
          font-size: 19px;
          color: #FFF8F1;
        }

        .admin-side-brand span {
          font-size: 12px;
          color: #C99A45;
          font-weight: 600;
        }

        .admin-side-nav {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .admin-side-nav a {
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

        .admin-side-nav a:hover {
          background: rgba(255, 248, 241, 0.1);
          color: #FFF8F1;
        }

        .admin-side-nav a.active {
          background: rgba(201, 154, 69, 0.22);
          border: 1px solid rgba(201, 154, 69, 0.6);
          color: #FFF8F1;
        }

        .admin-main {
          min-width: 0;
        }

        .admin-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 24px;
        }

        @media (max-width: 980px) {
          .admin-shell {
            grid-template-columns: 1fr;
          }
          .admin-sidebar {
            position: static;
          }
          .admin-side-nav {
            flex-direction: row;
            flex-wrap: wrap;
          }
        }
      `}</style>

      <aside className="admin-sidebar">
        <div className="admin-side-brand">
          <strong>Admin Atelier</strong>
          <span>GoldenGifts Operations</span>
        </div>

        <nav className="admin-side-nav">
          {ADMIN_NAV.map((item) => (
            <NavLink key={item.path} to={item.path}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
          <Link to="/" style={{ marginTop: 10, borderTop: "1px solid rgba(255,255,255,0.12)", paddingTop: 14 }}>
            <span>🛍️</span>
            <span>Back to Storefront</span>
          </Link>
        </nav>
      </aside>

      <section className="admin-main">
        <div className="admin-top-bar">
          <div>
            <h1 style={{ fontSize: 30, color: "var(--navy)" }}>{title}</h1>
            {subtitle && (
              <p style={{ color: "var(--text-subtle)", fontSize: 14, marginTop: 4 }}>
                {subtitle}
              </p>
            )}
          </div>
          {actions}
        </div>
        {children}
      </section>
    </div>
  );
}
