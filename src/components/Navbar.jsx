
import React, { useEffect, useState } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import authService from "../services/authService";

export default function Navbar({ cartCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(() => authService.isLoggedIn());
  const [currentUser, setCurrentUser] = useState(() => authService.getCurrentUser());
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setLoggedIn(authService.isLoggedIn());
    setCurrentUser(authService.getCurrentUser());
  }, [location]);

  useEffect(() => {
    const syncAuth = () => {
      setLoggedIn(authService.isLoggedIn());
      setCurrentUser(authService.getCurrentUser());
    };
    window.addEventListener("storage", syncAuth);
    return () => window.removeEventListener("storage", syncAuth);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    authService.logout();
    setLoggedIn(false);
    setCurrentUser(null);
    closeMenu();
    navigate("/login");
  };

  const links = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: "AI Recommendations", path: "/recommendations" },
    { name: "Build a Hamper", path: "/hamper-builder" },
    ...(loggedIn
      ? [
          { name: "My Hampers", path: "/my-hamper" },
          { name: "Quotations", path: "/quotations" },
          { name: "My Orders", path: "/orders" },
          ...(currentUser?.role === "ADMIN"
            ? [{ name: "Admin", path: "/admin/dashboard" }]
            : [])
        ]
      : [{ name: "My Orders", path: "/orders" }])
  ];

  return (
    <>
      <style>{`
        .eco-navbar {
          position: sticky;
          top: 0;
          z-index: 1000;
          width: 100%;
          background: rgba(255,255,255,0.96);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid #e8eee7;
          font-family: Inter, Arial, sans-serif;
        }

        .eco-nav-container {
          max-width: 1320px;
          min-height: 78px;
          margin: auto;
          padding: 0 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
        }

        .eco-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #174b35;
          flex-shrink: 0;
        }

        .eco-logo-icon {
          width: 42px;
          height: 42px;
          border-radius: 13px;
          background: #e8f3e9;
          display: grid;
          place-items: center;
          font-size: 25px;
        }

        .eco-logo-text {
          font-size: 21px;
          font-weight: 800;
          letter-spacing: -0.8px;
        }

        .eco-logo-text span {
          color: #72a66e;
        }

        .eco-nav-links {
          display: flex;
          align-items: center;
          gap: 27px;
        }

        .eco-nav-links a {
          text-decoration: none;
          color: #58675e;
          font-size: 13px;
          font-weight: 600;
          transition: 0.2s;
          white-space: nowrap;
        }

        .eco-nav-links a:hover,
        .eco-nav-links a.active {
          color: #237448;
        }

        .eco-nav-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .eco-cart {
          position: relative;
          text-decoration: none;
          color: #234c37;
          font-size: 21px;
          padding: 8px;
        }

        .eco-cart-count {
          position: absolute;
          top: 0;
          right: 0;
          min-width: 17px;
          height: 17px;
          border-radius: 50%;
          background: #e4a84c;
          color: white;
          font-size: 10px;
          display: grid;
          place-items: center;
        }

        .eco-login {
          text-decoration: none;
          color: #28563b;
          font-size: 13px;
          font-weight: 700;
          padding: 11px 16px;
        }

        .eco-register {
          background: #215d3d;
          color: white;
          text-decoration: none;
          padding: 12px 19px;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 700;
          transition: 0.25s;
        }

        .eco-register:hover {
          background: #16472d;
          transform: translateY(-2px);
        }

        .eco-menu-btn {
          display: none;
          border: none;
          background: #edf5ed;
          color: #215d3d;
          font-size: 24px;
          width: 42px;
          height: 42px;
          border-radius: 9px;
          cursor: pointer;
        }

        @media(max-width: 1050px) {
          .eco-nav-links {
            gap: 15px;
          }

          .eco-nav-links a {
            font-size: 12px;
          }
        }

        @media(max-width: 850px) {
          .eco-menu-btn {
            display: block;
          }

          .eco-nav-links {
            display: none;
            position: absolute;
            top: 78px;
            left: 0;
            width: 100%;
            padding: 20px 6%;
            background: white;
            border-bottom: 1px solid #e8eee7;
            flex-direction: column;
            align-items: flex-start;
            gap: 20px;
          }

          .eco-nav-links.open {
            display: flex;
          }

          .eco-nav-actions {
            gap: 7px;
          }

          .eco-login {
            display: none;
          }
        }

        @media(max-width: 480px) {
          .eco-nav-container {
            padding: 0 4%;
          }

          .eco-logo-text {
            font-size: 18px;
          }

          .eco-register {
            padding: 10px 12px;
            font-size: 11px;
          }
        }
      `}</style>

      <header className="eco-navbar">
        <div className="eco-nav-container">

          <Link to="/" className="eco-logo" onClick={closeMenu}>
            <div className="eco-logo-icon">🌿</div>
            <div className="eco-logo-text">
              Eco<span>Gifts</span>
            </div>
          </Link>

          <nav className={`eco-nav-links ${menuOpen ? "open" : ""}`}>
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
          </nav>

          <div className="eco-nav-actions">

            <Link to="/hamper-builder" className="eco-cart">
              🛍️
              {cartCount > 0 && (
                <span className="eco-cart-count">
                  {cartCount}
                </span>
              )}
            </Link>

            {loggedIn ? (
              <>
                <Link to="/profile" className="eco-login" onClick={closeMenu}>
                  {currentUser?.name || "Profile"}
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="eco-register"
                  style={{ border: "none", cursor: "pointer" }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="eco-login" onClick={closeMenu}>
                  Login
                </Link>

                <Link to="/register" className="eco-register" onClick={closeMenu}>
                  Get Started
                </Link>
              </>
            )}

            <button
              className="eco-menu-btn"
              onClick={() => setMenuOpen(!menuOpen)}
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
