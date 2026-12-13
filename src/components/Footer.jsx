import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <>
      <style>{`
        .lux-footer {
          background: linear-gradient(155deg, #0f172a 0%, #1e1b4b 65%, #172554 100%);
          color: #e2e8f0;
          padding: 68px 5% 28px;
          margin-top: auto;
          position: relative;
          overflow: hidden;
        }

        .lux-footer::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #2563eb, #8b5cf6, #f97316);
        }

        .lux-footer-grid {
          max-width: 1320px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1.2fr;
          gap: 40px;
        }

        .lux-footer-logo {
          font-family: var(--font-display);
          font-size: 26px;
          font-weight: 800;
          color: #ffffff;
          letter-spacing: -0.03em;
          margin-bottom: 14px;
        }

        .lux-footer-logo span {
          background: linear-gradient(135deg, #38bdf8, #f97316);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .lux-footer-desc {
          color: #94a3b8;
          font-size: 13.5px;
          line-height: 1.75;
          max-width: 310px;
        }

        .lux-footer-badges {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 18px;
        }

        .lux-footer-chip {
          font-size: 11px;
          font-weight: 700;
          padding: 6px 11px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #e2e8f0;
        }

        .lux-footer h3 {
          font-size: 14px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #ffffff;
          margin-bottom: 18px;
        }

        .lux-footer-links {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .lux-footer-links a {
          color: #cbd5e1;
          text-decoration: none;
          font-size: 13.5px;
          transition: color 0.2s ease, transform 0.2s ease;
        }

        .lux-footer-links a:hover {
          color: #fb923c;
          transform: translateX(4px);
        }

        .lux-footer-contact {
          font-size: 13.5px;
          color: #cbd5e1;
          line-height: 2;
        }

        .lux-footer-bottom {
          max-width: 1320px;
          margin: 44px auto 0;
          padding-top: 22px;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          font-size: 12.5px;
          color: #94a3b8;
        }

        @media (max-width: 900px) {
          .lux-footer-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 560px) {
          .lux-footer-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <footer className="lux-footer">
        <div className="lux-footer-grid">
          <div>
            <div className="lux-footer-logo">
              ✦ Eco<span>Gifts</span>
            </div>
            <p className="lux-footer-desc">
              Elevated sustainable gifting for forward-thinking teams. Curate bespoke hampers,
              unlock bulk corporate pricing, and track every order seamlessly.
            </p>
            <div className="lux-footer-badges">
              <span className="lux-footer-chip">Carbon-Conscious</span>
              <span className="lux-footer-chip">GST Invoicing</span>
              <span className="lux-footer-chip">AI Curated</span>
            </div>
          </div>

          <div>
            <h3>Shop & Curate</h3>
            <div className="lux-footer-links">
              <Link to="/products">All Products</Link>
              <Link to="/recommendations">AI Gift Advisor</Link>
              <Link to="/hamper-builder">Custom Hamper Studio</Link>
              <Link to="/cart">Cart & Checkout</Link>
            </div>
          </div>

          <div>
            <h3>Account & Orders</h3>
            <div className="lux-footer-links">
              <Link to="/my-hamper">Saved Hampers</Link>
              <Link to="/quotations">My Quotations</Link>
              <Link to="/orders">My Orders</Link>
              <Link to="/profile">Company Profile</Link>
            </div>
          </div>

          <div>
            <h3>Corporate Desk</h3>
            <div className="lux-footer-contact">
              <div>support@ecogifts.com</div>
              <div>+91 80 4120 9800</div>
              <div>Bengaluru • Mumbai • Delhi NCR</div>
            </div>
          </div>
        </div>

        <div className="lux-footer-bottom">
          <span>© {new Date().getFullYear()} EcoGifts Corporate Platform. All rights reserved.</span>
          <span>Crafted with vibrant sustainable design</span>
        </div>
      </footer>
    </>
  );
}
