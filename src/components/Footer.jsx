
import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <>
      <style>{`
        .eco-footer {
          background: #173e2c;
          color: #ffffff;
          padding: 65px 5% 22px;
          font-family: Inter, Arial, sans-serif;
        }

        .eco-footer-container {
          max-width: 1250px;
          margin: auto;
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1.2fr;
          gap: 45px;
        }

        .eco-footer-brand {
          font-size: 25px;
          font-weight: 850;
          letter-spacing: -1px;
        }

        .eco-footer-brand span {
          color: #9dc98b;
        }

        .eco-footer-description {
          color: #b8cdbd;
          font-size: 13px;
          line-height: 1.9;
          margin-top: 17px;
          max-width: 290px;
        }

        .eco-footer-heading {
          font-size: 14px;
          font-weight: 800;
          margin-bottom: 20px;
          color: #ffffff;
        }

        .eco-footer-links {
          display: flex;
          flex-direction: column;
          gap: 13px;
        }

        .eco-footer-links a {
          color: #b8cdbd;
          text-decoration: none;
          font-size: 12px;
          transition: 0.2s;
        }

        .eco-footer-links a:hover {
          color: #a6d18f;
          padding-left: 4px;
        }

        .eco-footer-contact {
          color: #b8cdbd;
          font-size: 12px;
          line-height: 2.1;
        }

        .eco-footer-social {
          display: flex;
          gap: 11px;
          margin-top: 20px;
        }

        .eco-footer-social a {
          width: 35px;
          height: 35px;
          border-radius: 50%;
          background: #28553c;
          color: white;
          display: grid;
          place-items: center;
          text-decoration: none;
          font-size: 13px;
          transition: 0.2s;
        }

        .eco-footer-social a:hover {
          background: #7eaa73;
          transform: translateY(-3px);
        }

        .eco-footer-bottom {
          max-width: 1250px;
          margin: 50px auto 0;
          padding-top: 22px;
          border-top: 1px solid #365c45;
          display: flex;
          justify-content: space-between;
          gap: 15px;
          flex-wrap: wrap;
          color: #a9c0ae;
          font-size: 11px;
        }

        @media(max-width: 850px) {
          .eco-footer-container {
            grid-template-columns: repeat(2, 1fr);
            gap: 35px;
          }
        }

        @media(max-width: 480px) {
          .eco-footer {
            padding-top: 45px;
          }

          .eco-footer-container {
            grid-template-columns: 1fr 1fr;
            gap: 30px 15px;
          }

          .eco-footer-brand-section {
            grid-column: 1 / -1;
          }

          .eco-footer-bottom {
            flex-direction: column;
            text-align: center;
          }
        }
      `}</style>

      <footer className="eco-footer">

        <div className="eco-footer-container">

          <div className="eco-footer-brand-section">

            <div className="eco-footer-brand">
              🌿 Eco<span>Gifts</span>
            </div>

            <p className="eco-footer-description">
              Thoughtful gifting. Sustainable choices.
              Discover eco-friendly corporate gifts and
              create meaningful experiences for your team.
            </p>

            <div className="eco-footer-social">
              <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram">ig</a>
              <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label="LinkedIn">in</a>
              <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook">f</a>
            </div>

          </div>

          <div>
            <h3 className="eco-footer-heading">Explore</h3>

            <div className="eco-footer-links">
              <Link to="/">Home</Link>
              <Link to="/products">All Products</Link>
              <Link to="/recommendations">AI Recommendations</Link>
              <Link to="/hamper-builder">Build a Hamper</Link>
            </div>
          </div>

          <div>
            <h3 className="eco-footer-heading">Customer</h3>

            <div className="eco-footer-links">
              <Link to="/login">Login</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/orders">My Orders</Link>
              <Link to="/quotation">My Quotations</Link>
            </div>
          </div>

          <div>
            <h3 className="eco-footer-heading">Contact Us</h3>

            <div className="eco-footer-contact">
              <p>✉ support@ecogifts.com</p>
              <p>☎ +91 XXXXX XXXXX</p>
              <p>📍 India</p>
            </div>
          </div>

        </div>

        <div className="eco-footer-bottom">
          <span>© {new Date().getFullYear()} EcoGifts. All rights reserved.</span>
          <span>Made with 🌿 for a greener future.</span>
        </div>

      </footer>
    </>
  );
}
