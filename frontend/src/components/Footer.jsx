import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <>
      <style>{`
        .gg-footer {
          background: #0B3829;
          color: #F7EFE5;
          padding: 68px 5% 28px;
          margin-top: auto;
          position: relative;
          border-top: 2px solid #C99A45;
        }

        .gg-footer-grid {
          max-width: 1320px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1.2fr;
          gap: 40px;
        }

        .gg-footer-logo {
          font-family: var(--font-display);
          font-size: 26px;
          font-weight: 700;
          color: #FFF8F1;
          letter-spacing: -0.02em;
          margin-bottom: 14px;
        }

        .gg-footer-logo span {
          color: #C99A45;
        }

        .gg-footer-desc {
          color: rgba(247, 239, 229, 0.78);
          font-size: 13.5px;
          line-height: 1.75;
          max-width: 320px;
        }

        .gg-footer-badges {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 18px;
        }

        .gg-footer-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 5px 11px;
          border-radius: 999px;
          background: rgba(255, 248, 241, 0.08);
          border: 1px solid rgba(201, 154, 69, 0.35);
          color: #F7EFE5;
        }

        .gg-footer h3 {
          font-family: var(--font-sans);
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #C99A45;
          margin-bottom: 18px;
        }

        .gg-footer-links {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .gg-footer-links a {
          color: rgba(255, 248, 241, 0.85);
          text-decoration: none;
          font-size: 13.5px;
          transition: color 0.2s ease, transform 0.2s ease;
        }

        .gg-footer-links a:hover {
          color: #C99A45;
          transform: translateX(4px);
        }

        .gg-footer-contact {
          font-size: 13.5px;
          color: rgba(255, 248, 241, 0.84);
          line-height: 2;
        }

        .gg-footer-bottom {
          max-width: 1320px;
          margin: 44px auto 0;
          padding-top: 22px;
          border-top: 1px solid rgba(201, 154, 69, 0.22);
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          font-size: 12.5px;
          color: rgba(247, 239, 229, 0.68);
        }

        @media (max-width: 900px) {
          .gg-footer-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 560px) {
          .gg-footer-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <footer className="gg-footer">
        <div className="gg-footer-grid">
          <div>
            <div className="gg-footer-logo">
              Golden<span>Gifts</span>
            </div>
            <p className="gg-footer-desc">
              A luxury gifting house crafting memorable bespoke hampers, timeless keepsakes, and
              seamless corporate gifting with elevated presentation.
            </p>
            <div className="gg-footer-badges">
              <span className="gg-footer-chip">Bespoke Wrapping</span>
              <span className="gg-footer-chip">GST Invoicing</span>
              <span className="gg-footer-chip">3D Unboxing</span>
            </div>
          </div>

          <div>
            <h3>Collections</h3>
            <div className="gg-footer-links">
              <Link to="/products">All Collections</Link>
              <Link to="/gift-detective">Gift Detective</Link>
              <Link to="/hamper-builder">Hamper Atelier</Link>
              <Link to="/3d-unboxing">3D Unboxing</Link>
            </div>
          </div>

          <div>
            <h3>Client Services</h3>
            <div className="gg-footer-links">
              <Link to="/my-hamper">Saved Hampers</Link>
              <Link to="/quotations">Corporate Quotations</Link>
              <Link to="/orders">My Orders</Link>
              <Link to="/profile">Account Profile</Link>
            </div>
          </div>

          <div>
            <h3>Concierge Desk</h3>
            <div className="gg-footer-contact">
              <div>concierge@goldengifts.com</div>
              <div>+91 80 4120 9800</div>
              <div>Bengaluru • Mumbai • New Delhi</div>
            </div>
          </div>
        </div>

        <div className="gg-footer-bottom">
          <span>© {new Date().getFullYear()} GoldenGifts Atelier. All rights reserved.</span>
          <span>Thoughtfully curated luxury gifting</span>
        </div>
      </footer>
    </>
  );
}
