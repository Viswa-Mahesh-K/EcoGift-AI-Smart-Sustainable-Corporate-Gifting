import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import buyerService from "../services/buyerService";

function GiftCrestMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="9" width="18" height="12" rx="2.5" stroke="#C8A45D" strokeWidth="1.8" />
      <path d="M12 9V21" stroke="#C8A45D" strokeWidth="1.8" />
      <path d="M3 14H21" stroke="#C8A45D" strokeWidth="1.6" />
      <path
        d="M12 9C12 6.5 9.8 4 7.8 4C6.3 4 5.5 5.2 5.5 6.4C5.5 7.9 7.2 9 12 9ZM12 9C12 6.5 14.2 4 16.2 4C17.7 4 18.5 5.2 18.5 6.4C18.5 7.9 16.8 9 12 9Z"
        stroke="#C8A45D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [, setAuthTick] = useState(0);

  const { cartSummary, showToast } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const notifRef = useRef(null);
  const ideasRef = useRef(null);
  const authRef = useRef(null);

  useEffect(() => {
    const syncAuth = () => setAuthTick((t) => t + 1);
    window.addEventListener("storage", syncAuth);
    return () => window.removeEventListener("storage", syncAuth);
  }, []);

  const loggedIn = authService.isLoggedIn();
  const currentUser = authService.getCurrentUser();
  const role = currentUser?.role;

  useEffect(() => {
    if (!loggedIn) return;
    let active = true;
    buyerService
      .getNotifications()
      .then((res) => {
        if (!active) return;
        const list = res.notifications || res.data || [];
        setNotifications(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [loggedIn]);

  useEffect(() => {
    const closeOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (ideasRef.current && !ideasRef.current.contains(e.target)) setIdeasOpen(false);
      if (authRef.current && !authRef.current.contains(e.target)) setAuthMenuOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, []);

  const closeAllMenus = () => {
    setMenuOpen(false);
    setIdeasOpen(false);
    setNotifOpen(false);
    setAuthMenuOpen(false);
  };

  const handleLogout = () => {
    authService.logout();
    setNotifications([]);
    setAuthTick((t) => t + 1);
    closeAllMenus();
    showToast("Signed out of Corporate Impressions", "info");
    navigate("/login");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    closeAllMenus();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  };

  const handleAnchorNav = (sectionId) => {
    closeAllMenus();
    if (location.pathname !== "/") {
      navigate(`/#${sectionId}`);
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 150);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleMarkAllRead = async () => {
    try {
      await buyerService.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // silent
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const sellerLinks = [
    { name: "Seller Hub", path: "/seller/dashboard" },
    { name: "Growth Advisor", path: "/seller/growth" },
    { name: "My Products", path: "/seller/products" },
    { name: "Orders", path: "/seller/orders" },
    { name: "Earnings", path: "/seller/earnings" }
  ];

  const adminLinks = [
    { name: "Admin Hub", path: "/admin/dashboard" },
    { name: "Users", path: "/admin/users" },
    { name: "Approvals", path: "/admin/approvals" },
    { name: "Products", path: "/admin/products" },
    { name: "Orders", path: "/admin/orders" },
    { name: "Quotations", path: "/admin/quotations" }
  ];

  const giftingIdeasLinks = [
    { name: "AI Gift Advisor", path: "/recommendations", desc: "Personalized eco-friendly bundles" },
    { name: "Hamper Studio", path: "/hamper-builder", desc: "Build custom corporate hampers" },
    { name: "3D Unbox Preview", path: "/3d-unboxing", desc: "Interactive fullscreen unboxing" },
    { name: "Gift Detective", path: "/gift-detective", desc: "AI occasion curator" },
    { name: "Shop by Mood", path: "/shop-by-mood", desc: "Curated emotion collections" },
    { name: "Compatibility Check", path: "/compatibility", desc: "Pair items gracefully" },
    { name: "Collaborative Rooms", path: "/rooms", desc: "Group gifting together" },
    ...(loggedIn
      ? [
          { name: "Buyer Dashboard", path: "/buyer/dashboard", desc: "Orders, quotes & saved hampers" },
          { name: "Scheduled Surprises", path: "/scheduled-gifts", desc: "Plan corporate milestones" },
          { name: "Gift Memory Vault", path: "/memories", desc: "Keepsake digital albums" }
        ]
      : [])
  ];

  const profileTarget =
    role === "ADMIN"
      ? "/admin/dashboard"
      : role === "SELLER"
        ? "/seller/dashboard"
        : "/buyer/dashboard";

  return (
    <>
      <style>{`
        .ci-promo {
          background: #102038;
          color: #FAF7F2;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.03em;
          padding: 8px 5%;
          text-align: center;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          border-bottom: 1px solid rgba(200, 164, 93, 0.35);
        }

        .ci-promo-tag {
          color: #C8A45D;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          font-size: 10.5px;
        }

        .ci-header {
          position: sticky;
          top: 0;
          z-index: 1000;
          width: 100%;
          background: rgba(255, 253, 249, 0.96);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid #E5DDD0;
        }

        .ci-nav-wrap {
          max-width: 1380px;
          min-height: 76px;
          margin: 0 auto;
          padding: 0 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }

        .ci-logo {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          flex-shrink: 0;
        }

        .ci-logo-mark {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: #102038;
          border: 1px solid rgba(200, 164, 93, 0.55);
          display: grid;
          place-items: center;
        }

        .ci-logo-name {
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 700;
          color: #102038;
          letter-spacing: -0.02em;
          line-height: 1.05;
        }

        .ci-logo-name span {
          color: #9E7B3B;
        }

        .ci-logo-sub {
          display: block;
          font-family: var(--font-sans);
          font-size: 9.5px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #9E7B3B;
          margin-top: 2px;
        }

        .ci-links {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .ci-links a,
        .ci-nav-btn {
          text-decoration: none;
          background: none;
          border: none;
          padding: 6px 2px;
          font-size: 13px;
          font-weight: 600;
          color: #1B2330;
          white-space: nowrap;
          position: relative;
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .ci-links a::after,
        .ci-nav-btn::after {
          content: "";
          position: absolute;
          left: 0;
          bottom: 0;
          width: 0;
          height: 2px;
          background: #C8A45D;
          transition: width 0.25s ease;
        }

        .ci-links a:hover,
        .ci-links a.active,
        .ci-nav-btn:hover {
          color: #9E7B3B;
        }

        .ci-links a:hover::after,
        .ci-links a.active::after,
        .ci-nav-btn:hover::after {
          width: 100%;
        }

        .ci-dropdown-wrap {
          position: relative;
        }

        .ci-dropdown-menu {
          position: absolute;
          top: calc(100% + 12px);
          left: 0;
          min-width: 265px;
          background: #FFFDF9;
          border: 1px solid #E5DDD0;
          border-radius: 14px;
          padding: 10px;
          box-shadow: 0 18px 40px rgba(16, 32, 56, 0.14);
          z-index: 1200;
          display: grid;
          gap: 4px;
        }

        .ci-dropdown-item {
          display: block;
          padding: 9px 12px;
          border-radius: 10px;
          text-decoration: none;
          transition: background 0.18s ease;
        }

        .ci-dropdown-item:hover {
          background: #F3EDE2;
        }

        .ci-dropdown-item strong {
          display: block;
          font-size: 13px;
          color: #102038;
        }

        .ci-dropdown-item span {
          font-size: 11.5px;
          color: #6E7480;
        }

        .ci-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .ci-icon-btn {
          position: relative;
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: #F3EDE2;
          border: 1px solid #E5DDD0;
          color: #102038;
          display: grid;
          place-items: center;
          text-decoration: none;
          cursor: pointer;
          font-size: 16px;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .ci-icon-btn:hover {
          border-color: #C8A45D;
          background: #FFFDF9;
        }

        .ci-badge {
          position: absolute;
          top: -5px;
          right: -5px;
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          border-radius: 999px;
          background: #9E7B3B;
          color: #FFFFFF;
          font-size: 10px;
          font-weight: 700;
          display: grid;
          place-items: center;
        }

        .ci-search-bar {
          background: #F3EDE2;
          border-bottom: 1px solid #E5DDD0;
          padding: 10px 4%;
        }

        .ci-search-inner {
          max-width: 1380px;
          margin: 0 auto;
          display: flex;
          gap: 10px;
        }

        .ci-search-inner input {
          flex: 1;
          padding: 10px 14px;
          border-radius: 10px;
          border: 1px solid #E5DDD0;
          background: #FFFFFF;
          font-size: 13.5px;
        }

        .ci-user-link {
          text-decoration: none;
          padding: 8px 12px;
          border-radius: 10px;
          background: #FFFFFF;
          border: 1px solid #E5DDD0;
          color: #102038;
          font-size: 12.5px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
        }

        .ci-user-link:hover {
          border-color: #C8A45D;
          background: #F3EDE2;
        }

        .ci-role-chip {
          padding: 2px 7px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 700;
          background: #F3EDE2;
          color: #102038;
          border: 1px solid rgba(200, 164, 93, 0.45);
        }

        .ci-quote-cta {
          padding: 9px 15px;
          border-radius: 10px;
          border: 1px solid #C8A45D;
          background: #C8A45D;
          color: #102038;
          font-size: 12.5px;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.2s ease, color 0.2s ease;
        }

        .ci-quote-cta:hover {
          background: #9E7B3B;
          border-color: #9E7B3B;
          color: #FFFFFF;
        }

        .ci-primary-cta {
          padding: 9px 14px;
          border-radius: 10px;
          border: 1px solid #102038;
          background: #102038;
          color: #FAF7F2;
          font-size: 12.5px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.2s ease;
        }

        .ci-primary-cta:hover {
          background: #182B49;
        }

        .ci-menu-toggle {
          display: none;
          width: 38px;
          height: 38px;
          border-radius: 10px;
          border: 1px solid #E5DDD0;
          background: #FFFFFF;
          color: #102038;
          font-size: 18px;
          cursor: pointer;
        }

        .ci-mobile-extra {
          display: none;
        }

        @media (max-width: 1220px) {
          .ci-links {
            gap: 11px;
          }
          .ci-links a,
          .ci-nav-btn {
            font-size: 12.5px;
          }
        }

        @media (max-width: 1060px) {
          .ci-menu-toggle {
            display: grid;
            place-items: center;
          }

          .ci-links {
            display: none;
            position: absolute;
            top: 76px;
            left: 0;
            width: 100%;
            padding: 18px 5% 24px;
            background: #FFFDF9;
            border-bottom: 1px solid #E5DDD0;
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
            box-shadow: 0 18px 34px rgba(16, 32, 56, 0.12);
          }

          .ci-links.open {
            display: flex;
          }

          .ci-user-link,
          .ci-desktop-only {
            display: none;
          }

          .ci-mobile-extra {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            padding-top: 10px;
            border-top: 1px solid #E5DDD0;
            width: 100%;
          }
        }
      `}</style>

      <div className="ci-promo">
        <span className="ci-promo-tag">Corporate Impressions</span>
        <span>
          Bespoke Sustainable B2B Gifting • Automated GST Quotations • Custom Branding &amp; 3D Unboxing
        </span>
      </div>

      <header className="ci-header">
        <div className="ci-nav-wrap">
          <Link
            to={role === "ADMIN" ? "/admin/dashboard" : role === "SELLER" ? "/seller/dashboard" : "/"}
            className="ci-logo"
            onClick={closeAllMenus}
          >
            <div className="ci-logo-mark">
              <GiftCrestMark />
            </div>
            <div>
              <div className="ci-logo-name">
                Corporate <span>Impressions</span>
              </div>
              <span className="ci-logo-sub">Luxury Sustainable Gifting</span>
            </div>
          </Link>

          <nav className={`ci-links ${menuOpen ? "open" : ""}`}>
            {role === "SELLER" ? (
              sellerLinks.map((link) => (
                <NavLink key={link.path} to={link.path} onClick={closeAllMenus}>
                  {link.name}
                </NavLink>
              ))
            ) : role === "ADMIN" ? (
              adminLinks.map((link) => (
                <NavLink key={link.path} to={link.path} onClick={closeAllMenus}>
                  {link.name}
                </NavLink>
              ))
            ) : (
              <>
                <NavLink to="/" end onClick={closeAllMenus}>
                  Home
                </NavLink>
                <NavLink to="/products" onClick={closeAllMenus}>
                  Corporate Gifts
                </NavLink>
                <button type="button" className="ci-nav-btn" onClick={() => handleAnchorNav("solutions")}>
                  Solutions
                </button>
                <button type="button" className="ci-nav-btn" onClick={() => handleAnchorNav("industries")}>
                  Industries
                </button>
                <button type="button" className="ci-nav-btn" onClick={() => handleAnchorNav("about")}>
                  About Us
                </button>
                <button type="button" className="ci-nav-btn" onClick={() => handleAnchorNav("resources")}>
                  Resources
                </button>
                <button type="button" className="ci-nav-btn" onClick={() => handleAnchorNav("contact")}>
                  Contact
                </button>

                <div className="ci-dropdown-wrap" ref={ideasRef}>
                  <button
                    type="button"
                    className="ci-nav-btn"
                    onClick={() => setIdeasOpen((v) => !v)}
                  >
                    Studio &amp; AI ▾
                  </button>

                  {ideasOpen && (
                    <div className="ci-dropdown-menu">
                      {giftingIdeasLinks.map((item) => (
                        <Link
                          key={item.path}
                          to={item.path}
                          className="ci-dropdown-item"
                          onClick={closeAllMenus}
                        >
                          <strong>{item.name}</strong>
                          <span>{item.desc}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="ci-mobile-extra">
              {loggedIn ? (
                <>
                  <Link to={profileTarget} className="btn btn-outline btn-sm" onClick={closeAllMenus}>
                    {currentUser?.name || "Dashboard"}
                  </Link>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleLogout}>
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline btn-sm" onClick={closeAllMenus}>
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary btn-sm" onClick={closeAllMenus}>
                    Buyer Register
                  </Link>
                  <Link to="/register/seller" className="btn btn-gold btn-sm" onClick={closeAllMenus}>
                    Seller Register
                  </Link>
                </>
              )}
              {role !== "ADMIN" && role !== "SELLER" && (
                <Link
                  to={loggedIn ? "/quotations" : "/create-hamper"}
                  className="btn btn-gold btn-sm"
                  onClick={closeAllMenus}
                >
                  Request a Quote
                </Link>
              )}
            </div>
          </nav>

          <div className="ci-actions">
            {role !== "ADMIN" && role !== "SELLER" && (
              <button
                type="button"
                className="ci-icon-btn"
                aria-label="Search gifts"
                onClick={() => setSearchOpen((s) => !s)}
                title="Search corporate gifts"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21L16.65 16.65" strokeLinecap="round" />
                </svg>
              </button>
            )}

            {loggedIn && (
              <div className="ci-dropdown-wrap" ref={notifRef}>
                <button
                  type="button"
                  className="ci-icon-btn"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((v) => !v)}
                  title="Notifications"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && <span className="ci-badge">{unreadCount}</span>}
                </button>

                {notifOpen && (
                  <div className="ci-dropdown-menu" style={{ left: "auto", right: 0, width: 300 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 8px 8px", borderBottom: "1px solid #E5DDD0" }}>
                      <strong style={{ fontSize: 13, color: "#102038" }}>Notifications</strong>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          style={{ background: "none", border: "none", color: "#9E7B3B", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div style={{ padding: 14, fontSize: 12.5, color: "#6E7480", textAlign: "center" }}>
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <div key={n.id} style={{ padding: "8px 10px", borderRadius: 10, background: n.isRead ? "transparent" : "#F3EDE2", fontSize: 12 }}>
                          <strong style={{ display: "block", color: "#102038" }}>{n.title}</strong>
                          <span style={{ color: "#4B5565" }}>{n.message}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {role !== "ADMIN" && role !== "SELLER" && (
              <Link to="/cart" className="ci-icon-btn" aria-label="Shopping Cart" title="Shopping Cart">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                {cartSummary.itemCount > 0 && (
                  <span className="ci-badge">{cartSummary.itemCount}</span>
                )}
              </Link>
            )}

            {role !== "ADMIN" && role !== "SELLER" && (
              <Link
                to={loggedIn ? "/quotations" : "/create-hamper"}
                className="ci-quote-cta ci-desktop-only"
                onClick={closeAllMenus}
              >
                Request a Quote
              </Link>
            )}

            {loggedIn ? (
              <>
                <Link to={profileTarget} className="ci-user-link" onClick={closeAllMenus}>
                  <span>{currentUser?.name || "Dashboard"}</span>
                  {role && <span className="ci-role-chip">{role}</span>}
                </Link>
                <button type="button" onClick={handleLogout} className="ci-primary-cta ci-desktop-only">
                  Logout
                </button>
              </>
            ) : (
              <div className="ci-dropdown-wrap ci-desktop-only" ref={authRef}>
                <div style={{ display: "flex", gap: 6 }}>
                  <Link to="/login" className="ci-user-link" onClick={closeAllMenus}>
                    Login
                  </Link>
                  <button
                    type="button"
                    className="ci-primary-cta"
                    onClick={() => setAuthMenuOpen((v) => !v)}
                  >
                    Register ▾
                  </button>
                </div>
                {authMenuOpen && (
                  <div className="ci-dropdown-menu" style={{ left: "auto", right: 0 }}>
                    <Link to="/register" className="ci-dropdown-item" onClick={closeAllMenus}>
                      <strong>Corporate Buyer Registration</strong>
                      <span>Order bulk gifts, hampers &amp; quotations</span>
                    </Link>
                    <Link to="/register/seller" className="ci-dropdown-item" onClick={closeAllMenus}>
                      <strong>Seller Partner Registration</strong>
                      <span>List sustainable corporate gift products</span>
                    </Link>
                    <Link to="/login?role=ADMIN" className="ci-dropdown-item" onClick={closeAllMenus}>
                      <strong>Admin Portal Sign In</strong>
                      <span>Platform governance &amp; approvals</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              className="ci-menu-toggle"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {searchOpen && role !== "ADMIN" && role !== "SELLER" && (
          <div className="ci-search-bar">
            <form onSubmit={handleSearchSubmit} className="ci-search-inner">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search corporate hampers, bamboo deskware, insulated bottles, artisan gifts..."
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Search
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSearchOpen(false)}>
                Close
              </button>
            </form>
          </div>
        )}
      </header>
    </>
  );
}
