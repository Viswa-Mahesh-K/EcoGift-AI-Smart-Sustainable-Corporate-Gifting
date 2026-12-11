import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/storeContextValue";
import productService from "../services/productService";
import { CATEGORY_SHOWCASE } from "../utils/productVisuals";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const { showToast } = useStore();

  useEffect(() => {
    productService
      .getAllProducts({ limit: 8 })
      .then((res) => {
        const data = res.data;
        const list = Array.isArray(data) ? data : data?.products || res.products || [];
        setProducts(list);
      })
      .catch(() => {
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const trendingProducts = products.slice(0, 4);
  const recommendedProducts = products.slice(4, 8).length ? products.slice(4, 8) : products.slice(0, 4);

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast("Subscribed! Your corporate gifting lookbook is on the way.", "success");
    setEmail("");
  };

  return (
    <>
      <style>{`
        .home-hero {
          background: radial-gradient(circle at 80% 20%, rgba(56, 189, 248, 0.22), transparent 40%),
                      radial-gradient(circle at 18% 85%, rgba(249, 115, 22, 0.24), transparent 45%),
                      linear-gradient(135deg, #0f172a 0%, #1e1b4b 56%, #312e81 100%);
          color: #ffffff;
          padding: 64px 5% 76px;
          position: relative;
          overflow: hidden;
        }

        .home-hero-inner {
          max-width: 1320px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.05fr 1fr;
          gap: 44px;
          align-items: center;
        }

        .hero-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 14px;
          border-radius: 999px;
          background: rgba(237, 233, 254, 0.14);
          border: 1px solid rgba(196, 181, 253, 0.35);
          color: #ddd6fe;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 20px;
        }

        .hero-title {
          font-size: clamp(36px, 4.6vw, 58px);
          font-weight: 800;
          line-height: 1.07;
          margin-bottom: 18px;
        }

        .hero-title span {
          background: linear-gradient(135deg, #fb923c, #fbbf24);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .hero-sub {
          color: #cbd5e1;
          font-size: 16.5px;
          line-height: 1.7;
          max-width: 540px;
          margin-bottom: 28px;
        }

        .hero-cta-row {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 34px;
        }

        .hero-metrics {
          display: grid;
          grid-template-columns: repeat(3, minmax(110px, 1fr));
          gap: 16px;
          max-width: 520px;
        }

        .hero-metric {
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 14px;
          padding: 14px;
        }

        .hero-metric strong {
          display: block;
          font-family: var(--font-display);
          font-size: 22px;
          color: #ffffff;
        }

        .hero-metric span {
          font-size: 12px;
          color: #cbd5e1;
        }

        .hero-visual-wrap {
          position: relative;
        }

        .hero-image-frame {
          border-radius: 26px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.22);
          box-shadow: 0 30px 70px rgba(0, 0, 0, 0.45);
          aspect-ratio: 16 / 10;
          background: #1e1b4b;
        }

        .hero-image-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.6s ease;
        }

        .hero-visual-wrap:hover .hero-image-frame img {
          transform: scale(1.04);
        }

        .hero-float-card {
          position: absolute;
          bottom: -18px;
          left: 22px;
          background: rgba(253, 251, 247, 0.96);
          color: var(--navy);
          padding: 14px 18px;
          border-radius: 16px;
          box-shadow: var(--shadow-lg);
          display: flex;
          align-items: center;
          gap: 12px;
          animation: floatBob 4s ease-in-out infinite;
        }

        @keyframes floatBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }

        .hero-float-badge {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: linear-gradient(135deg, #f97316, #fb923c);
          color: #ffffff;
          display: grid;
          place-items: center;
          font-size: 19px;
        }

        /* Sections */
        .home-section {
          max-width: 1320px;
          margin: 0 auto;
          padding: 64px 5% 0;
        }

        .section-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 28px;
        }

        .section-eyebrow {
          font-size: 12px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--electric-blue);
          margin-bottom: 6px;
        }

        .section-title {
          font-size: clamp(24px, 3vw, 34px);
          color: var(--navy);
        }

        /* Category Showcase Grid */
        .cat-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;
        }

        .cat-card {
          position: relative;
          border-radius: 20px;
          overflow: hidden;
          text-decoration: none;
          background: #ffffff;
          border: 1px solid var(--border);
          box-shadow: var(--shadow-sm);
          transition: transform 0.28s ease, box-shadow 0.28s ease;
        }

        .cat-card:hover {
          transform: translateY(-6px);
          box-shadow: var(--shadow-md);
        }

        .cat-card-img {
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: var(--lavender-bg);
        }

        .cat-card-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.45s ease;
        }

        .cat-card:hover .cat-card-img img {
          transform: scale(1.08);
        }

        .cat-card-body {
          padding: 15px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .cat-card-body h3 {
          font-size: 16px;
          color: var(--navy);
          margin-bottom: 3px;
        }

        .cat-card-body p {
          margin: 0;
          font-size: 12px;
          color: var(--text-subtle);
        }

        .cat-arrow {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--lavender-bg);
          color: var(--indigo);
          display: grid;
          place-items: center;
          font-weight: 800;
          flex-shrink: 0;
        }

        /* Product Grid */
        .home-product-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        /* Promo Banners */
        .promo-grid {
          display: grid;
          grid-template-columns: 1.15fr 1fr;
          gap: 22px;
        }

        .promo-banner {
          border-radius: 24px;
          padding: 32px;
          display: grid;
          grid-template-columns: 1.2fr 0.9fr;
          gap: 20px;
          align-items: center;
          overflow: hidden;
          position: relative;
          box-shadow: var(--shadow-md);
        }

        .promo-banner-navy {
          background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%);
          color: #ffffff;
        }

        .promo-banner-orange {
          background: linear-gradient(135deg, #fff7ed 0%, #ede9fe 100%);
          border: 1px solid rgba(249, 115, 22, 0.25);
          color: var(--navy);
        }

        .promo-banner img {
          width: 100%;
          aspect-ratio: 1 / 1;
          object-fit: cover;
          border-radius: 18px;
          box-shadow: var(--shadow-md);
          transition: transform 0.4s ease;
        }

        .promo-banner:hover img {
          transform: scale(1.05) rotate(-1deg);
        }

        /* Newsletter */
        .newsletter-card {
          margin: 64px auto 72px;
          max-width: 1320px;
          padding: 0 5%;
        }

        .newsletter-inner {
          background: linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #2563eb 100%);
          border-radius: 28px;
          padding: 48px 42px;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 28px;
          flex-wrap: wrap;
          box-shadow: var(--shadow-lg);
        }

        .newsletter-form {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          flex: 1;
          max-width: 470px;
        }

        .newsletter-form input {
          flex: 1;
          min-width: 220px;
          padding: 14px 16px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          background: rgba(255, 255, 255, 0.14);
          color: #ffffff;
          font-size: 14px;
        }

        .newsletter-form input::placeholder {
          color: #cbd5e1;
        }

        @media (max-width: 1080px) {
          .home-hero-inner,
          .promo-grid {
            grid-template-columns: 1fr;
          }
          .cat-grid,
          .home-product-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 600px) {
          .cat-grid,
          .home-product-grid,
          .promo-banner {
            grid-template-columns: 1fr;
          }
          .hero-float-card {
            position: static;
            margin-top: 14px;
          }
          .newsletter-inner {
            padding: 32px 22px;
          }
        }
      `}</style>

      {/* HERO SECTION */}
      <section className="home-hero">
        <div className="home-hero-inner">
          <div>
            <div className="hero-kicker">
              ✦ AI-Powered Sustainable Corporate Gifting & Lifestyle
            </div>
            <h1 className="hero-title">
              Gifting That Feels <span>Iconic</span> & Greener.
            </h1>
            <p className="hero-sub">
              Discover curated electronics, watches, eco-apparel, wellness sets, and custom
              gift hampers—backed by instant Gemini AI curation, GST quotations, and bulk
              fulfillment.
            </p>
            <div className="hero-cta-row">
              <Link to="/products" className="btn btn-accent">
                Shop Collection →
              </Link>
              <Link to="/hamper-builder" className="btn btn-primary">
                Build Custom Hamper
              </Link>
              <Link
                to="/recommendations"
                className="btn btn-outline"
                style={{ background: "rgba(255,255,255,0.12)", color: "#fff", borderColor: "rgba(255,255,255,0.28)" }}
              >
                Ask AI Advisor
              </Link>
            </div>

            <div className="hero-metrics">
              <div className="hero-metric">
                <strong>12% Off</strong>
                <span>Bulk Tier Savings</span>
              </div>
              <div className="hero-metric">
                <strong>100%</strong>
                <span>Verified Stock</span>
              </div>
              <div className="hero-metric">
                <strong>Instant</strong>
                <span>PDF Quotations</span>
              </div>
            </div>
          </div>

          <div className="hero-visual-wrap">
            <div className="hero-image-frame">
              <img
                src="/images/hero-hamper.jpg"
                alt="Luxury sustainable corporate gift hamper"
              />
            </div>
            <div className="hero-float-card">
              <div className="hero-float-badge">🎁</div>
              <div>
                <strong style={{ display: "block", fontSize: 14 }}>
                  Executive Welcome Box
                </strong>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Curated with real-time stock & GST pricing
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED CATEGORIES */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">Shop By Category</div>
            <h2 className="section-title">Featured Collections</h2>
          </div>
          <Link to="/products" className="btn btn-outline">
            Explore All Categories →
          </Link>
        </div>

        <div className="cat-grid">
          {CATEGORY_SHOWCASE.map((cat) => (
            <Link
              key={cat.key}
              to={`/products?category=${encodeURIComponent(cat.label)}`}
              className="cat-card"
            >
              <div className="cat-card-img">
                <img src={cat.image} alt={cat.label} loading="lazy" />
              </div>
              <div className="cat-card-body">
                <div>
                  <h3>{cat.label}</h3>
                  <p>{cat.tagline}</p>
                </div>
                <span className="cat-arrow">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* TRENDING PRODUCTS */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">Trending Now</div>
            <h2 className="section-title">Best-Selling Sustainable Picks</h2>
          </div>
          <Link to="/products" className="btn btn-primary">
            View Full Catalog
          </Link>
        </div>

        {loading ? (
          <div className="home-product-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: 340 }} />
            ))}
          </div>
        ) : (
          <div className="home-product-grid">
            {trendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* SPECIAL OFFERS & PROMO BANNERS */}
      <section className="home-section">
        <div className="promo-grid">
          <div className="promo-banner promo-banner-navy">
            <div>
              <span
                className="pill-badge"
                style={{ background: "rgba(249,115,22,0.22)", color: "#fed7aa", marginBottom: 12 }}
              >
                Bulk Corporate Offer
              </span>
              <h3 style={{ fontSize: 26, marginBottom: 10 }}>
                Save up to 12% on Team Welcome Kits
              </h3>
              <p style={{ color: "#cbd5e1", fontSize: 14, lineHeight: 1.6, marginBottom: 18 }}>
                Mix tech, drinkware, watches, and organic wellness into bespoke hampers with
                instant PDF quotes.
              </p>
              <Link to="/hamper-builder" className="btn btn-accent">
                Launch Hamper Studio
              </Link>
            </div>
            <img src="/images/watches-chrono.jpg" alt="Executive Watch Collection" />
          </div>

          <div className="promo-banner promo-banner-orange">
            <div>
              <span
                className="pill-badge"
                style={{ background: "#4f46e5", color: "#fff", marginBottom: 12 }}
              >
                Gemini AI Powered
              </span>
              <h3 style={{ fontSize: 24, marginBottom: 10 }}>
                Smart Gift Matching in Seconds
              </h3>
              <p style={{ color: "#475569", fontSize: 14, lineHeight: 1.6, marginBottom: 18 }}>
                Describe your occasion, headcount, and budget—our AI curates verified in-stock
                combos.
              </p>
              <Link to="/recommendations" className="btn btn-navy">
                Try AI Advisor →
              </Link>
            </div>
            <img src="/images/beauty-wellness.jpg" alt="Botanical Wellness Hampers" />
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS / RECOMMENDED */}
      <section className="home-section">
        <div className="section-head">
          <div>
            <div className="section-eyebrow">New Arrivals & Curated Picks</div>
            <h2 className="section-title">Recommended For Your Team</h2>
          </div>
          <Link to="/recommendations" className="btn btn-outline">
            Personalize With AI →
          </Link>
        </div>

        {loading ? (
          <div className="home-product-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: 340 }} />
            ))}
          </div>
        ) : (
          <div className="home-product-grid">
            {recommendedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* NEWSLETTER */}
      <section className="newsletter-card">
        <div className="newsletter-inner">
          <div style={{ maxWidth: 520 }}>
            <h2 style={{ fontSize: 28, marginBottom: 8 }}>
              Get Seasonal Gifting Lookbooks & Exclusive Bulk Deals
            </h2>
            <p style={{ color: "#cbd5e1", fontSize: 14.5, lineHeight: 1.6 }}>
              Join 1,500+ HR & procurement leaders receiving curated eco-gifting ideas and
              early-bird festive discounts.
            </p>
          </div>
          <form className="newsletter-form" onSubmit={handleNewsletter}>
            <input
              type="email"
              required
              placeholder="Enter your work email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-accent">
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
