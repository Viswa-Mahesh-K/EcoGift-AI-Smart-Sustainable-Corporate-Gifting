import { Link, useLocation } from "react-router-dom";

const ADMIN_NAV = [
  { label: "Dashboard Overview", path: "/admin/dashboard", icon: "📊" },
  { label: "Manage Buyers", path: "/admin/users?role=BUYER", icon: "🏢" },
  { label: "Manage Sellers", path: "/admin/users?role=SELLER", icon: "🏪" },
  { label: "Seller Approval", path: "/admin/approvals?section=SELLERS", icon: "🛡️" },
  { label: "Product Approval", path: "/admin/approvals?section=PRODUCTS", icon: "✅" },
  { label: "Manage Products", path: "/admin/products", icon: "🎁" },
  { label: "Manage Orders", path: "/admin/orders", icon: "📦" },
  { label: "Inventory Management", path: "/admin/inventory", icon: "📋" },
  { label: "Payment Management", path: "/admin/payments", icon: "💳" },
  { label: "Reports and Analytics", path: "/admin/dashboard#analytics", icon: "📈" }
];

export default function AdminLayout({ title, subtitle, actions = null, children }) {
  const location = useLocation();
  const currentFull = `${location.pathname}${location.search || ""}${location.hash || ""}`;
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
          background: linear-gradient(170deg, #102038 0%, #182B49 100%);
          color: #FAF7F2;
          border: 1px solid rgba(200, 164, 93, 0.42);
          border-radius: 22px;
          padding: 24px 18px;
          position: sticky;
          top: 94px;
          box-shadow: var(--shadow-lg);
        }

        .admin-side-brand {
          padding: 0 10px 18px;
          border-bottom: 1px solid rgba(200, 164, 93, 0.3);
          margin-bottom: 18px;
        }

        .admin-side-brand strong {
          display: block;
          font-family: var(--font-display);
          font-size: 19px;
          color: #FAF7F2;
        }

        .admin-side-brand span {
          font-size: 12px;
          color: #C8A45D;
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
          color: rgba(250, 247, 242, 0.84);
          transition: background 0.2s ease, color 0.2s ease;
        }

        .admin-side-nav a:hover {
          background: rgba(255, 253, 249, 0.1);
          color: #FAF7F2;
        }

        .admin-side-nav a.active {
          background: rgba(200, 164, 93, 0.22);
          border: 1px solid rgba(200, 164, 93, 0.65);
          color: #FAF7F2;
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
          <strong>Admin Governance</strong>
          <span>Corporate Impressions</span>
        </div>

        <nav className="admin-side-nav">
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={currentFull === item.path ? "active" : ""}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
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
