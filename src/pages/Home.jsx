
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="home-page">
      <style>{`
        .home-page { font-family: Arial, sans-serif; color: #183b2b; }
        .hero {
          min-height: 430px; display: flex; flex-direction: column;
          justify-content: center; align-items: center; text-align: center;
          padding: 40px 20px; background: linear-gradient(120deg,#e5f4e9,#f7f8ed);
        }
        .hero h1 { font-size: clamp(32px,5vw,54px); max-width: 750px; margin: 0 0 18px; }
        .hero p { max-width: 600px; line-height: 1.7; color: #567064; }
        .actions { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 25px; }
        .btn { padding: 13px 22px; border-radius: 8px; text-decoration: none; font-weight: bold; }
        .primary { background: #23734a; color: white; }
        .secondary { border: 1px solid #23734a; color: #23734a; }
        .features { display: grid; grid-template-columns: repeat(auto-fit,minmax(220px,1fr)); gap: 20px; padding: 55px 7%; }
        .feature { background: #fff; border: 1px solid #e4ebe5; border-radius: 12px; padding: 25px; }
        .feature h3 { margin-top: 0; }
      `}</style>

      <section className="hero">
        <h1>Make Every Gift Meaningful</h1>
        <p>
          Discover sustainable corporate gifts, create personalised hampers,
          and manage bulk orders with EcoGifts.
        </p>
        <div className="actions">
          <Link to="/products" className="btn primary">Explore Products</Link>
          <Link to="/create-hamper" className="btn secondary">Create a Hamper</Link>
        </div>
      </section>

      <section className="features">
        <div className="feature">
          <h3>🌱 Sustainable Products</h3>
          <p>Discover thoughtful products made with sustainability in mind.</p>
        </div>
        <div className="feature">
          <h3>🎁 Custom Hampers</h3>
          <p>Combine products to create personalised corporate gift hampers.</p>
        </div>
        <div className="feature">
          <h3>📄 Easy Quotations</h3>
          <p>Generate quotations based on your selected products and quantities.</p>
        </div>
        <div className="feature">
          <h3>📦 Bulk Orders</h3>
          <p>Manage your corporate gifting orders in one place.</p>
        </div>
      </section>
    </div>
  );
}
