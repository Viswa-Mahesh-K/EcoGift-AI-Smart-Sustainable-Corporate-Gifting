import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import buyerService from "../services/buyerService";

function GiftRibbonMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="9" width="18" height="12" rx="2.5" stroke="#C99A45" strokeWidth="1.8" />
      <path d="M12 9V21" stroke="#C99A45" strokeWidth="1.8" />
      <path d="M3 14H21" stroke="#C99A45" strokeWidth="1.6" />
      <path
        d="M12 9C12 6.5 9.8 4 7.8 4C6.3 4 5.5 5.2 5.5 6.4C5.5 7.9 7.2 9 12 9ZM12 9C12 6.5 14.2 4 16.2 4C17.7 4 18.5 5.2 18.5 6.4C18.5 7.9 16.8 9 12 9Z"
        stroke="#C99A45"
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
  const [notifications, setNotifications] = useState([]);
  const [, setAuthTick] = useState(0);

  const { cartSummary, showToast } = useStore();
  useLocation();
  const navigate = useNavigate();
  const notifRef = useRef(null);
  const ideasRef = useRef(null);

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
    };
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, []);

  const closeAllMenus = () => {
    setMenuOpen(false);
    setIdeasOpen(false);
    setNotifOpen(false);
  };

  const handleLogout = () => {
    authService.logout();
    setNotifications([]);
    setAuthTick((t) => t + 1);
    closeAllMenus();
    showToast("Signed out of GoldenGifts", "info");
    navigate("/login");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    closeAllMenus();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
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

  const primaryLinks =
    role === "SELLER"
      ? [
          { name: "Seller Hub", path: "/seller/dashboard" },
          { name: "Growth Advisor", path: "/seller/growth" },
          { name: "My Products", path: "/seller/products" },
          { name: "Orders", path: "/seller/orders" },
          { name: "Earnings", path: "/seller/earnings" }
        ]
      : role === "ADMIN"
        ? [
            { name: "Admin Hub", path: "/admin/dashboard" },
            { name: "Users", path: "/admin/users" },
            { name: "Approvals", path: "/admin/approvals" },
            { name: "Categories", path: "/admin/categories" },
            { name: "Orders", path: "/admin/orders" },
            { name: "Payments", path: "/admin/payments" },
            { name: "Payouts", path: "/admin/payouts" }
          ]
        : [
            { name: "Home", path: "/" },
            { name: "Collections", path: "/products" },
            { name: "3D Unbox", path: "/3d-unboxing" },
            { name: "Hamper Studio", path: "/hamper-builder" },
            ...(loggedIn ? [{ name: "My Orders", path: "/orders" }] : [])
          ];

  const giftingIdeasLinks = [
    { name: "Gift Detective", path: "/gift-detective", desc: "AI occasion curator" },
    { name: "Shop by Mood", path: "/shop-by-mood", desc: "Curated emotion collections" },
    { name: "AI Gift Advisor", path: "/recommendations", desc: "Bespoke budget bundles" },
    { name: "Compatibility Check", path: "/compatibility", desc: "Pair items gracefully" },
    { name: "Gift Studio", path: "/customize", desc: "Engrave & monogram gifts" },
    { name: "Collaborative Rooms", path: "/rooms", desc: "Group gifting together" },
    ...(loggedIn
      ? [
          { name: "Scheduled Surprises", path: "/scheduled-gifts", desc: "Plan future occasions" },
          { name: "Gift Memory Vault", path: "/memories", desc: "Keepsake albums" }
        ]
      : [])
  ];

  const profileTarget =
    role === "ADMIN" ? "/admin/dashboard" : role === "SELLER" ? "/seller/profile" : "/profile";

  return (
    <>
      <style>{`
        .gg-promo {
          background: #0B3829;
          color: #FFF8F1;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.03em;
          padding: 8px 5%;
          text-align: center;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          border-bottom: 1px solid rgba(201, 154, 69, 0.3);
        }

        .gg-promo-tag {
          color: #C99A45;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          font-size: 10.5px;
        }

        .gg-header {
          position: sticky;
          top: 0;
          z-index: 1000;
          width: 100%;
          background: rgba(255, 248, 241, 0.95);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid #EADBC8;
        }

        .gg-nav-wrap {
          max-width: 1320px;
          min-height: 76px;
          margin: 0 auto;
          padding: 0 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .gg-logo {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          flex-shrink: 0;
        }

        .gg-logo-mark {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: #064B35;
          border: 1px solid rgba(201, 154, 69, 0.45);
          display: grid;
          place-items: center;
        }

        .gg-logo-name {
          font-family: var(--font-display);
          font-size: 22px;
          font-weight: 700;
          color: #064B35;
          letter-spacing: -0.02em;
        }

        .gg-logo-name span {
          color: #C99A45;
        }

        .gg-links {
          display: flex;
          align-items: center;
          gap: 22px;
        }

        .gg-links a,
        .gg-ideas-trigger {
          text-decoration: none;
          background: none;
          border: none;
          padding: 6px 2px;
          font-size: 13.5px;
          font-weight: 600;
          color: #252525;
          white-space: nowrap;
          position: relative;
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .gg-links a::after {
          content: "";
          position: absolute;
          left: 0;
          bottom: 0;
          width: 0;
          height: 2px;
          background: #C99A45;
          transition: width 0.25s ease;
        }

        .gg-links a:hover,
        .gg-links a.active,
        .gg-ideas-trigger:hover {
          color: #064B35;
        }

        .gg-links a:hover::after,
        .gg-links a.active::after {
          width: 100%;
        }

        .gg-dropdown-wrap {
          position: relative;
        }

        .gg-dropdown-menu {
          position: absolute;
          top: calc(100% + 12px);
          left: 0;
          min-width: 260px;
          background: #FFF8F1;
          border: 1px solid #EADBC8;
          border-radius: 16px;
          padding: 10px;
          box-shadow: 0 18px 40px rgba(11, 56, 41, 0.14);
          z-index: 1200;
          display: grid;
          gap: 4px;
        }

        .gg-dropdown-item {
          display: block;
          padding: 9px 12px;
          border-radius: 10px;
          text-decoration: none;
          transition: background 0.18s ease;
        }

        .gg-dropdown-item:hover {
          background: #F7EFE5;
        }

        .gg-dropdown-item strong {
          display: block;
          font-size: 13px;
          color: #064B35;
        }

        .gg-dropdown-item span {
          font-size: 11.5px;
          color: #6e6a63;
        }

        .gg-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .gg-icon-btn {
          position: relative;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: #F7EFE5;
          border: 1px solid #EADBC8;
          color: #064B35;
          display: grid;
          place-items: center;
          text-decoration: none;
          cursor: pointer;
          font-size: 16px;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .gg-icon-btn:hover {
          border-color: #C99A45;
          background: #FFF8F1;
        }

        .gg-badge {
          position: absolute;
          top: -5px;
          right: -5px;
          min-width: 19px;
          height: 19px;
          padding: 0 5px;
          border-radius: 999px;
          background: #C99A45;
          color: #FFFFFF;
          font-size: 10.5px;
          font-weight: 700;
          display: grid;
          place-items: center;
        }

        .gg-search-bar {
          background: #F7EFE5;
          border-bottom: 1px solid #EADBC8;
          padding: 10px 5%;
        }

        .gg-search-inner {
          max-width: 1320px;
          margin: 0 auto;
          display: flex;
          gap: 10px;
        }

        .gg-search-inner input {
          flex: 1;
          padding: 10px 14px;
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #FFFFFF;
          font-size: 13.5px;
        }

        .gg-user-link {
          text-decoration: none;
          padding: 8px 13px;
          border-radius: 10px;
          background: #FFFFFF;
          border: 1px solid #EADBC8;
          color: #064B35;
          font-size: 13px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .gg-user-link:hover {
          border-color: #C99A45;
          background: #F7EFE5;
        }

        .gg-role-chip {
          padding: 2px 7px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 700;
          background: #F7EFE5;
          color: #064B35;
          border: 1px solid rgba(201, 154, 69, 0.4);
        }

        .gg-primary-cta {
          padding: 9px 16px;
          border-radius: 10px;
          border: 1px solid #064B35;
          background: #064B35;
          color: #FFF8F1;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .gg-primary-cta:hover {
          background: #0B3829;
        }

        .gg-menu-toggle {
          display: none;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #FFFFFF;
          color: #064B35;
          font-size: 18px;
          cursor: pointer;
        }

        .gg-mobile-extra {
          display: none;
        }

        @media (max-width: 1060px) {
          .gg-links {
            gap: 14px;
          }
        }

        @media (max-width: 920px) {
          .gg-menu-toggle {
            display: grid;
            place-items: center;
          }

          .gg-links {
            display: none;
            position: absolute;
            top: 76px;
            left: 0;
            width: 100%;
            padding: 18px 6% 24px;
            background: #FFF8F1;
            border-bottom: 1px solid #EADBC8;
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
            box-shadow: 0 18px 34px rgba(11, 56, 41, 0.12);
          }

          .gg-links.open {
            display: flex;
          }

          .gg-user-link {
            display: none;
          }

          .gg-mobile-extra {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px solid #EADBC8;
            width: 100%;
          }
        }
      `}</style>

      <div className="gg-promo">
        <span className="gg-promo-tag">GoldenGifts Atelier</span>
        <span>
          Complimentary Silk Ribbon &amp; Luxury Packaging on Curated Collections • Instant AI Curation
        </span>
      </div>

      <header className="gg-header">
        <div className="gg-nav-wrap">
          <Link
            to={role === "ADMIN" ? "/admin/dashboard" : role === "SELLER" ? "/seller/dashboard" : "/"}
            className="gg-logo"
            onClick={closeAllMenus}
          >
            <div className="gg-logo-mark">
              <GiftRibbonMark />
            </div>
            <div className="gg-logo-name">
              Golden<span>Gifts</span>
            </div>
          </Link>

          <nav className={`gg-links ${menuOpen ? "open" : ""}`}>
            {primaryLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                onClick={closeAllMenus}
              >
                {link.name}
              </NavLink>
            ))}

            {role !== "ADMIN" && role !== "SELLER" && (
              <>
                <NavLink to="/products#categories" onClick={closeAllMenus}>
                  Categories
                </NavLink>

                <div className="gg-dropdown-wrap" ref={ideasRef}>
                  <button
                    type="button"
                    className="gg-ideas-trigger"
                    onClick={() => setIdeasOpen((v) => !v)}
                  >
                    Gifting Ideas ▾
                  </button>

                  {ideasOpen && (
                    <div className="gg-dropdown-menu">
                      {giftingIdeasLinks.map((item) => (
                        <Link
                          key={item.path}
                          to={item.path}
                          className="gg-dropdown-item"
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

            <div className="gg-mobile-extra">
              {loggedIn ? (
                <Link to={profileTarget} className="btn btn-outline btn-sm" onClick={closeAllMenus}>
                  {currentUser?.name || "Profile"}
                </Link>
              ) : (
                <Link to="/login" className="btn btn-outline btn-sm" onClick={closeAllMenus}>
                  Sign In
                </Link>
              )}
            </div>
          </nav>

          <div className="gg-actions">
            {role !== "ADMIN" && role !== "SELLER" && (
              <button
                type="button"
                className="gg-icon-btn"
                aria-label="Search gifts"
                onClick={() => setSearchOpen((s) => !s)}
                title="Search collections"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21L16.65 16.65" strokeLinecap="round" />
                </svg>
              </button>
            )}

            {loggedIn && (
              <div className="gg-dropdown-wrap" ref={notifRef}>
                <button
                  type="button"
                  className="gg-icon-btn"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((v) => !v)}
                  title="Notifications"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && <span className="gg-badge">{unreadCount}</span>}
                </button>

                {notifOpen && (
                  <div className="gg-dropdown-menu" style={{ left: "auto", right: 0, width: 300 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 8px 8px", borderBottom: "1px solid #EADBC8" }}>
                      <strong style={{ fontSize: 13, color: "#064B35" }}>Notifications</strong>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          style={{ background: "none", border: "none", color: "#C99A45", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div style={{ padding: 14, fontSize: 12.5, color: "#6e6a63", textAlign: "center" }}>
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <div key={n.id} style={{ padding: "8px 10px", borderRadius: 10, background: n.isRead ? "transparent" : "#F7EFE5", fontSize: 12 }}>
                          <strong style={{ display: "block", color: "#064B35" }}>{n.title}</strong>
                          <span style={{ color: "#525252" }}>{n.message}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {role !== "ADMIN" && role !== "SELLER" && (
              <Link to="/cart" className="gg-icon-btn" aria-label="Shopping Cart" title="Shopping Cart">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                {cartSummary.itemCount > 0 && (
                  <span className="gg-badge">{cartSummary.itemCount}</span>
                )}
              </Link>
            )}

            {loggedIn ? (
              <>
                <Link to={profileTarget} className="gg-user-link" onClick={closeAllMenus}>
                  <span>{currentUser?.name || "Profile"}</span>
                  {role && <span className="gg-role-chip">{role}</span>}
                </Link>
                <button type="button" onClick={handleLogout} className="gg-primary-cta">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="gg-user-link" onClick={closeAllMenus}>
                  Sign In
                </Link>
                <Link to="/register" className="gg-primary-cta" onClick={closeAllMenus}>
                  Join Atelier
                </Link>
              </>
            )}

            <button
              type="button"
              className="gg-menu-toggle"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {searchOpen && role !== "ADMIN" && role !== "SELLER" && (
          <div className="gg-search-bar">
            <form onSubmit={handleSearchSubmit} className="gg-search-inner">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search watches, hampers, floral boxes, teen gifts..."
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
