import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [, setAuthTick] = useState(0);
  const { cartSummary, showToast } = useStore();
  useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const syncAuth = () => setAuthTick((t) => t + 1);
    window.addEventListener("storage", syncAuth);
    return () => window.removeEventListener("storage", syncAuth);
  }, []);

  const loggedIn = authService.isLoggedIn();
  const currentUser = authService.getCurrentUser();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    authService.logout();
    setAuthTick((t) => t + 1);
    closeMenu();
    showToast("Signed out successfully", "info");
    navigate("/login");
  };

  const role = currentUser?.role;
  const links =
    role === "SELLER"
      ? [
          { name: "Seller Hub", path: "/seller/dashboard" },
          { name: "Growth Advisor", path: "/seller/growth" },
          { name: "My Products", path: "/seller/products" },
          { name: "Negotiations", path: "/seller/negotiations" },
          { name: "Seller Orders", path: "/seller/orders" },
          { name: "Earnings", path: "/seller/earnings" }
        ]
      : role === "ADMIN"
        ? [
            { name: "Admin Hub", path: "/admin/dashboard" },
            { name: "Users", path: "/admin/users" },
            { name: "Approvals", path: "/admin/approvals" },
            { name: "Categories", path: "/admin/categories" },
            { name: "Orders", path: "/admin/orders" },
            { name: "Returns", path: "/admin/returns" },
            { name: "Payouts", path: "/admin/payouts" }
          ]
        : [
            { name: "Home", path: "/" },
            { name: "Products", path: "/products" },
            { name: "Gift Detective", path: "/gift-detective" },
            { name: "Moods", path: "/shop-by-mood" },
            { name: "3D Unbox", path: "/3d-unboxing" },
            { name: "Hamper Studio", path: "/hamper-builder" },
            { name: "Rooms", path: "/rooms" },
            ...(loggedIn
              ? [
                  { name: "Schedule", path: "/scheduled-gifts" },
                  { name: "Memories", path: "/memories" },
                  { name: "My Orders", path: "/orders" }
                ]
              : [{ name: "AI Advisor", path: "/recommendations" }])
          ];

  return (
    <>
      <style>{`
        .promo-strip {
          background: linear-gradient(90deg, #0f172a 0%, #1e1b4b 50%, #2563eb 100%);
          color: #f8fafc;
          font-size: 12px;
          font-weight: 600;
          padding: 8px 5%;
          text-align: center;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .promo-strip-pill {
          background: linear-gradient(135deg, #f97316, #fb923c);
          color: #ffffff;
          padding: 3px 10px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        .lux-navbar {
          position: sticky;
          top: 0;
          z-index: 1000;
          width: 100%;
          background: rgba(253, 251, 247, 0.88);
          backdrop-filter: blur(18px);
          border-bottom: 1px solid rgba(79, 70, 229, 0.12);
        }

        .lux-nav-container {
          max-width: 1320px;
          min-height: 76px;
          margin: 0 auto;
          padding: 0 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
        }

        .lux-logo {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          flex-shrink: 0;
        }

        .lux-logo-badge {
          width: 42px;
          height: 42px;
          border-radius: 13px;
          background: linear-gradient(135deg, #1e1b4b, #4f46e5);
          color: #ffffff;
          display: grid;
          place-items: center;
          font-size: 20px;
          box-shadow: 0 8px 18px rgba(79, 70, 229, 0.28);
        }

        .lux-logo-text {
          font-family: var(--font-display);
          font-size: 22px;
          font-weight: 800;
          color: var(--navy);
          letter-spacing: -0.03em;
        }

        .lux-logo-text span {
          background: linear-gradient(135deg, #2563eb, #f97316);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .lux-nav-links {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .lux-nav-links a {
          text-decoration: none;
          color: var(--text-muted);
          font-size: 13px;
          font-weight: 700;
          white-space: nowrap;
          padding: 6px 2px;
          position: relative;
          transition: color 0.2s ease;
        }

        .lux-nav-links a::after {
          content: "";
          position: absolute;
          left: 0;
          bottom: 0;
          width: 0;
          height: 2.5px;
          border-radius: 99px;
          background: linear-gradient(90deg, #2563eb, #f97316);
          transition: width 0.25s ease;
        }

        .lux-nav-links a:hover,
        .lux-nav-links a.active {
          color: var(--navy);
        }

        .lux-nav-links a:hover::after,
        .lux-nav-links a.active::after {
          width: 100%;
        }

        .lux-nav-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .lux-cart-btn {
          position: relative;
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: var(--lavender-bg);
          border: 1px solid var(--border-soft);
          color: var(--deep-purple);
          display: grid;
          place-items: center;
          text-decoration: none;
          font-size: 19px;
          transition: transform 0.2s ease, background 0.2s ease;
        }

        .lux-cart-btn:hover {
          transform: translateY(-2px);
          background: var(--lavender);
        }

        .lux-cart-badge {
          position: absolute;
          top: -5px;
          right: -5px;
          min-width: 20px;
          height: 20px;
          padding: 0 5px;
          border-radius: 999px;
          background: linear-gradient(135deg, #f97316, #ea580c);
          color: #ffffff;
          font-size: 11px;
          font-weight: 800;
          display: grid;
          place-items: center;
          box-shadow: 0 4px 10px rgba(249, 115, 22, 0.35);
        }

        .lux-user-pill {
          text-decoration: none;
          padding: 9px 14px;
          border-radius: 11px;
          background: #ffffff;
          border: 1px solid var(--border);
          color: var(--navy);
          font-size: 13px;
          font-weight: 700;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .lux-user-pill:hover {
          border-color: var(--indigo);
          background: var(--lavender-bg);
        }

        .lux-cta-btn {
          padding: 10px 16px;
          border-radius: 11px;
          border: none;
          background: linear-gradient(135deg, #f97316, #ea580c);
          color: #ffffff;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(249, 115, 22, 0.28);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .lux-cta-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 22px rgba(249, 115, 22, 0.38);
        }

        .lux-menu-btn {
          display: none;
          width: 42px;
          height: 42px;
          border-radius: 11px;
          border: 1px solid var(--border);
          background: #ffffff;
          color: var(--navy);
          font-size: 20px;
          cursor: pointer;
        }

        .lux-mobile-auth {
          display: none;
        }

        @media (max-width: 1120px) {
          .lux-nav-links {
            gap: 13px;
          }
          .lux-nav-links a {
            font-size: 12.5px;
          }
        }

        @media (max-width: 920px) {
          .lux-menu-btn {
            display: grid;
            place-items: center;
          }

          .lux-nav-links {
            display: none;
            position: absolute;
            top: 76px;
            left: 0;
            width: 100%;
            padding: 20px 6% 24px;
            background: rgba(253, 251, 247, 0.98);
            backdrop-filter: blur(18px);
            border-bottom: 1px solid var(--border);
            flex-direction: column;
            align-items: flex-start;
            gap: 14px;
            box-shadow: var(--shadow-md);
          }

          .lux-nav-links.open {
            display: flex;
          }

          .lux-user-pill {
            display: none;
          }

          .lux-mobile-auth {
            display: flex;
            gap: 10px;
            padding-top: 8px;
          }
        }
      `}</style>

      <div className="promo-strip">
        <span className="promo-strip-pill">New Season</span>
        <span>
          Save up to 12% on Bulk Corporate Hampers + Instant Gemini AI Product Curation
        </span>
      </div>

      <header className="lux-navbar">
        <div className="lux-nav-container">
          <Link
            to={role === "ADMIN" ? "/admin/dashboard" : role === "SELLER" ? "/seller/dashboard" : "/"}
            className="lux-logo"
            onClick={closeMenu}
          >
            <div className="lux-logo-badge">✦</div>
            <div className="lux-logo-text">
              Eco<span>Gifts</span>
            </div>
          </Link>

          <nav className={`lux-nav-links ${menuOpen ? "open" : ""}`}>
            {links.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                onClick={closeMenu}
              >
                {link.name}
              </NavLink>
            ))}

            <div className="lux-mobile-auth">
              {loggedIn ? (
                <Link to="/profile" className="btn btn-outline" onClick={closeMenu}>
                  {currentUser?.name || "My Profile"}
                </Link>
              ) : (
                <Link to="/login" className="btn btn-outline" onClick={closeMenu}>
                  Login
                </Link>
              )}
            </div>
          </nav>

          <div className="lux-nav-actions">
            {role !== "ADMIN" && role !== "SELLER" && (
              <Link to="/cart" className="lux-cart-btn" aria-label="Gift Cart">
                🛒
                {cartSummary.itemCount > 0 && (
                  <span className="lux-cart-badge">{cartSummary.itemCount}</span>
                )}
              </Link>
            )}

            {loggedIn ? (
              <>
                <Link
                  to={role === "ADMIN" ? "/admin/dashboard" : role === "SELLER" ? "/seller/profile" : "/profile"}
                  className="lux-user-pill"
                  onClick={closeMenu}
                >
                  {currentUser?.name || "Profile"}
                  {role && (
                    <span
                      style={{
                        marginLeft: 6,
                        padding: "2px 7px",
                        borderRadius: 999,
                        fontSize: 10,
                        fontWeight: 800,
                        background: "var(--lavender)",
                        color: "var(--purple)"
                      }}
                    >
                      {role}
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="lux-cta-btn"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="lux-user-pill" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="lux-cta-btn" onClick={closeMenu}>
                  Get Started
                </Link>
              </>
            )}

            <button
              type="button"
              className="lux-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
