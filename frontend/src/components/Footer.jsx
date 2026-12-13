import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <>
      <style>{`
        .ci-footer {
          background: #102038;
          color: #F3EDE2;
          padding: 68px 5% 28px;
          margin-top: auto;
          position: relative;
          border-top: 2px solid #C8A45D;
        }

        .ci-footer-grid {
          max-width: 1320px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1.2fr;
          gap: 40px;
        }

        .ci-footer-logo {
          font-family: var(--font-display);
          font-size: 25px;
          font-weight: 700;
          color: #FFFDF9;
          letter-spacing: -0.02em;
          margin-bottom: 14px;
        }

        .ci-footer-logo span {
          color: #C8A45D;
        }

        .ci-footer-desc {
          color: rgba(243, 237, 226, 0.8);
          font-size: 13.5px;
          line-height: 1.75;
          max-width: 330px;
        }

        .ci-footer-badges {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 18px;
        }

        .ci-footer-chip {
          font-size: 11px;
          font-weight: 600;
          padding: 5px 11px;
          border-radius: 999px;
          background: rgba(255, 253, 249, 0.08);
          border: 1px solid rgba(200, 164, 93, 0.4);
          color: #F3EDE2;
        }

        .ci-footer h3 {
          font-family: var(--font-sans);
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #C8A45D;
          margin-bottom: 18px;
        }

        .ci-footer-links {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .ci-footer-links a {
          color: rgba(255, 253, 249, 0.86);
          text-decoration: none;
          font-size: 13.5px;
          transition: color 0.2s ease, transform 0.2s ease;
        }

        .ci-footer-links a:hover {
          color: #C8A45D;
          transform: translateX(4px);
        }

        .ci-footer-contact {
          font-size: 13.5px;
          color: rgba(255, 253, 249, 0.84);
          line-height: 2;
        }

        .ci-footer-bottom {
          max-width: 1320px;
          margin: 44px auto 0;
          padding-top: 22px;
          border-top: 1px solid rgba(200, 164, 93, 0.24);
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          font-size: 12.5px;
          color: rgba(243, 237, 226, 0.68);
        }

        @media (max-width: 900px) {
          .ci-footer-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 560px) {
          .ci-footer-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <footer id="contact" className="ci-footer">
        <div className="ci-footer-grid">
          <div>
            <div className="ci-footer-logo">
              Corporate <span>Impressions</span>
            </div>
            <p className="ci-footer-desc">
              A luxury B2B corporate gifting house crafting bespoke sustainable hampers, automated GST
              quotations, and interactive 3D gift presentations for distinguished organizations.
            </p>
            <div className="ci-footer-badges">
              <span className="ci-footer-chip">Eco-Certified</span>
              <span className="ci-footer-chip">GST Invoicing</span>
              <span className="ci-footer-chip">3D Unboxing</span>
            </div>
          </div>

          <div>
            <h3>Corporate Gifting</h3>
            <div className="ci-footer-links">
              <Link to="/products">Corporate Gifts</Link>
              <Link to="/recommendations">AI Gift Advisor</Link>
              <Link to="/hamper-builder">Custom Hamper Builder</Link>
              <Link to="/3d-unboxing">3D Unboxing Studio</Link>
            </div>
          </div>

          <div>
            <h3>Account &amp; Portals</h3>
            <div className="ci-footer-links">
              <Link to="/register">Buyer Registration</Link>
              <Link to="/register/seller">Seller Registration</Link>
              <Link to="/quotations">Request &amp; View Quotes</Link>
              <Link to="/orders">Bulk Order Tracking</Link>
            </div>
          </div>

          <div>
            <h3>Corporate Concierge</h3>
            <div className="ci-footer-contact">
              <div>concierge@corporateimpressions.com</div>
              <div>+91 80 4120 9800</div>
              <div>Bengaluru • Mumbai • New Delhi</div>
              <div>Mon – Sat · 9:30 AM – 7:00 PM IST</div>
            </div>
          </div>
        </div>

        <div className="ci-footer-bottom">
          <span>© {new Date().getFullYear()} Corporate Impressions. All rights reserved.</span>
          <span>Thoughtful Gifts. Strong Impressions.</span>
        </div>
      </footer>
    </>
  );
}
