import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/storeContextValue";
import productService from "../services/productService";

const CURATED_COLLECTIONS = [
  {
    title: "Luxury Gift Hampers",
    subtitle: "Signature silk-ribboned boxes curated for milestone gifting",
    image: "/images/hero-hamper.jpg",
    link: "/products?category=Gift+Hampers"
  },
  {
    title: "Birthday Gifts",
    subtitle: "Thoughtful keepsakes & joyful experiences for every age",
    image: "/images/beauty-wellness.jpg",
    link: "/gift-detective"
  },
  {
    title: "Anniversary Gifts",
    subtitle: "Timeless heirloom watches, fragrances & keepsake chests",
    image: "/images/watches-chrono.jpg",
    link: "/products?category=Watches"
  },
  {
    title: "Corporate Gifting",
    subtitle: "Executive deskware & bulk welcome kits with GST billing",
    image: "/images/electronics-desk.jpg",
    link: "/hamper-builder"
  },
  {
    title: "Festive Collections",
    subtitle: "Handcrafted copperware, artisanal candles & celebration sets",
    image: "/images/home-candle-copper.jpg",
    link: "/products?category=Home+Products"
  },
  {
    title: "Personalized Gifts",
    subtitle: "Custom gift wraps, monograms & interactive 3D unboxing",
    image: "/images/stationery-notebook.jpg",
    link: "/3d-unboxing"
  }
];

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

  const featuredProducts = products.slice(0, 4);
  const bestSellerProducts = products.slice(4, 8).length ? products.slice(4, 8) : products.slice(0, 4);

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast("Subscribed to the GoldenGifts Lookbook & Private Offers.", "success");
    setEmail("");
  };

  return (
    <>
      <style>{`
        .gg-hero {
          background:
            radial-gradient(circle at 82% 28%, rgba(201, 154, 69, 0.14), transparent 44%),
            radial-gradient(circle at 12% 75%, rgba(6, 75, 53, 0.06), transparent 42%),
            #FFF8F1;
          padding: 64px 5% 76px;
          border-bottom: 1px solid #EADBC8;
        }

        .gg-hero-inner {
          max-width: 1320px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.05fr 1fr;
          gap: 54px;
          align-items: center;
        }

        .gg-hero-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 999px;
          background: #F7EFE5;
          border: 1px solid rgba(201, 154, 69, 0.45);
          color: #064B35;
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 22px;
        }

        .gg-hero-title {
          font-family: var(--font-display);
          font-size: clamp(40px, 4.8vw, 64px);
          font-weight: 700;
          line-height: 1.08;
          color: #064B35;
          margin-bottom: 20px;
        }

        .gg-hero-title em {
          font-style: italic;
          color: #C99A45;
          font-weight: 600;
        }

        .gg-hero-sub {
          color: #525252;
          font-size: 16.5px;
          line-height: 1.75;
          max-width: 520px;
          margin-bottom: 30px;
        }

        .gg-hero-ctas {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 36px;
        }

        .gg-hero-metrics {
          display: grid;
          grid-template-columns: repeat(3, minmax(110px, 1fr));
          gap: 14px;
          max-width: 520px;
        }

        .gg-hero-stat {
          background: #F7EFE5;
          border: 1px solid #EADBC8;
          border-radius: 14px;
          padding: 14px 16px;
        }

        .gg-hero-stat strong {
          display: block;
          font-family: var(--font-display);
          font-size: 22px;
          color: #064B35;
        }

        .gg-hero-stat span {
          font-size: 12px;
          color: #6e6a63;
        }

        .gg-hero-visual {
          position: relative;
        }

        .gg-hero-frame {
          border-radius: 26px;
          overflow: hidden;
          border: 1.5px solid rgba(201, 154, 69, 0.55);
          box-shadow: 0 28px 64px rgba(11, 56, 41, 0.14);
          aspect-ratio: 5 / 4;
          background: #F7EFE5;
        }

        .gg-hero-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.6s ease;
        }

        .gg-hero-visual:hover .gg-hero-frame img {
          transform: scale(1.03);
        }

        .gg-hero-badge-card {
          position: absolute;
          bottom: -20px;
          left: 24px;
          right: 24px;
          max-width: 380px;
          background: #FFF8F1;
          border: 1px solid #C99A45;
          border-radius: 16px;
          padding: 14px 18px;
          box-shadow: 0 14px 36px rgba(11, 56, 41, 0.16);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          text-decoration: none;
        }

        .gg-section {
          max-width: 1320px;
          margin: 0 auto;
          padding: 68px 5% 0;
        }

        .gg-section-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 30px;
        }

        .gg-eyebrow {
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #C99A45;
          margin-bottom: 6px;
        }

        .gg-section-title {
          font-family: var(--font-display);
          font-size: clamp(26px, 3vw, 36px);
          color: #064B35;
        }

        .gg-collections-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .gg-collection-card {
          background: #FFFFFF;
          border: 1px solid #EADBC8;
          border-radius: 18px;
          overflow: hidden;
          text-decoration: none;
          display: flex;
          flex-direction: column;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }

        .gg-collection-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 14px 32px rgba(11, 56, 41, 0.08);
          border-color: #C99A45;
        }

        .gg-collection-img {
          aspect-ratio: 16 / 10;
          overflow: hidden;
          background: #F7EFE5;
        }

        .gg-collection-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .gg-collection-card:hover .gg-collection-img img {
          transform: scale(1.06);
        }

        .gg-collection-body {
          padding: 18px 20px;
          background: #FFF8F1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex: 1;
        }

        .gg-collection-body h3 {
          font-family: var(--font-display);
          font-size: 20px;
          color: #064B35;
          margin-bottom: 4px;
        }

        .gg-collection-body p {
          margin: 0;
          font-size: 13px;
          color: #6e6a63;
          line-height: 1.45;
        }

        .gg-collection-arrow {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #F7EFE5;
          border: 1px solid #EADBC8;
          color: #C99A45;
          display: grid;
          place-items: center;
          font-weight: 700;
          flex-shrink: 0;
        }

        .gg-product-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .gg-atelier-band {
          max-width: 1320px;
          margin: 68px auto 0;
          padding: 0 5%;
        }

        .gg-atelier-card {
          background: #F7EFE5;
          border: 1px solid #EADBC8;
          border-radius: 24px;
          padding: 40px 42px;
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 32px;
          align-items: center;
        }

        .gg-atelier-card img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 18px;
          border: 1px solid rgba(201, 154, 69, 0.45);
        }

        .gg-newsletter {
          max-width: 1320px;
          margin: 68px auto 72px;
          padding: 0 5%;
        }

        .gg-newsletter-box {
          background: #0B3829;
          color: #FFF8F1;
          border: 1px solid rgba(201, 154, 69, 0.4);
          border-radius: 24px;
          padding: 42px 44px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 24px;
        }

        .gg-newsletter-form {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          min-width: 300px;
        }

        .gg-newsletter-form input {
          flex: 1;
          min-width: 220px;
          padding: 12px 16px;
          border-radius: 10px;
          border: 1px solid rgba(201, 154, 69, 0.45);
          background: #FFF8F1;
          color: #252525;
          font-size: 14px;
        }

        @media (max-width: 1100px) {
          .gg-product-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .gg-collections-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 860px) {
          .gg-hero-inner,
          .gg-atelier-card {
            grid-template-columns: 1fr;
          }
          .gg-collections-grid,
          .gg-product-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* HERO SECTION */}
      <section className="gg-hero">
        <div className="gg-hero-inner">
          <div>
            <span className="gg-hero-kicker">✦ GoldenGifts Luxury Atelier</span>
            <h1 className="gg-hero-title">
              Gifts for <em>Every</em> Occasion.
            </h1>
            <p className="gg-hero-sub">
              Thoughtfully curated hampers, timeless lifestyle keepsakes, and bespoke 3D gift
              presentation — crafted in deep emerald elegance for personal celebrations and
              distinguished corporate teams.
            </p>

            <div className="gg-hero-ctas">
              <Link to="/products" className="btn btn-primary">
                Explore Collections
              </Link>
              <Link to="/gift-detective" className="btn btn-outline">
                Find a Gift ✦
              </Link>
            </div>

            <div className="gg-hero-metrics">
              <div className="gg-hero-stat">
                <strong>15+</strong>
                <span>Curated Collections</span>
              </div>
              <div className="gg-hero-stat">
                <strong>3D</strong>
                <span>Fullscreen Unboxing</span>
              </div>
              <div className="gg-hero-stat">
                <strong>Up to 12%</strong>
                <span>Corporate Savings</span>
              </div>
            </div>
          </div>

          <div className="gg-hero-visual">
            <div className="gg-hero-frame">
              <img src="/images/hero-hamper.jpg" alt="GoldenGifts luxury ribboned gift box" />
            </div>
            <Link to="/3d-unboxing" className="gg-hero-badge-card">
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#C99A45" }}>
                  Interactive Preview
                </div>
                <strong style={{ fontSize: 15, color: "#064B35", fontFamily: "var(--font-display)" }}>
                  Open 3D Gift Unboxing Atelier
                </strong>
              </div>
              <span className="btn btn-primary btn-sm">▶ Play</span>
            </Link>
          </div>
        </div>
      </section>

      {/* EXPLORE OUR COLLECTIONS */}
      <section className="gg-section">
        <div className="gg-section-head">
          <div>
            <div className="gg-eyebrow">Curated Houses</div>
            <h2 className="gg-section-title">Explore Our Collections</h2>
          </div>
          <Link to="/products" className="btn btn-outline">
            View All Categories →
          </Link>
        </div>

        <div className="gg-collections-grid">
          {CURATED_COLLECTIONS.map((col) => (
            <Link key={col.title} to={col.link} className="gg-collection-card">
              <div className="gg-collection-img">
                <img src={col.image} alt={col.title} loading="lazy" />
              </div>
              <div className="gg-collection-body">
                <div>
                  <h3>{col.title}</h3>
                  <p>{col.subtitle}</p>
                </div>
                <span className="gg-collection-arrow">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="gg-section">
        <div className="gg-section-head">
          <div>
            <div className="gg-eyebrow">Signature Selection</div>
            <h2 className="gg-section-title">Featured Products</h2>
          </div>
          <Link to="/products" className="btn btn-primary">
            Explore Full Boutique
          </Link>
        </div>

        {loading ? (
          <div className="gg-product-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: 340 }} />
            ))}
          </div>
        ) : (
          <div className="gg-product-grid">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* BESPOKE HAMPER & 3D PERSONALIZATION BANNER */}
      <section className="gg-atelier-band">
        <div className="gg-atelier-card">
          <div>
            <span className="pill-badge" style={{ marginBottom: 14 }}>
              Bespoke Atelier Experience
            </span>
            <h2 style={{ fontSize: "clamp(26px, 3vw, 36px)", color: "#064B35", marginBottom: 12 }}>
              Personalize Box Wrapping, Silk Ribbons &amp; 3D Unboxing
            </h2>
            <p style={{ color: "#525252", fontSize: 15, lineHeight: 1.7, marginBottom: 22 }}>
              Compose custom multi-item hampers, select emerald or velvet boxes paired with champagne
              gold ribbons, craft a keepsake greeting card, and preview the unboxing in fullscreen 3D
              before checkout.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link to="/hamper-builder" className="btn btn-primary">
                Design a Custom Hamper
              </Link>
              <Link to="/3d-unboxing" className="btn btn-outline">
                Open 3D Unbox Studio
              </Link>
            </div>
          </div>
          <img src="/images/watches-chrono.jpg" alt="Curated luxury keepsake presentation" />
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="gg-section">
        <div className="gg-section-head">
          <div>
            <div className="gg-eyebrow">Client Favorites</div>
            <h2 className="gg-section-title">Best Sellers</h2>
          </div>
          <Link to="/recommendations" className="btn btn-outline">
            AI Gift Recommendations →
          </Link>
        </div>

        {loading ? (
          <div className="gg-product-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: 340 }} />
            ))}
          </div>
        ) : (
          <div className="gg-product-grid">
            {bestSellerProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* PRIVATE LOOKBOOK NEWSLETTER */}
      <section className="gg-newsletter">
        <div className="gg-newsletter-box">
          <div style={{ maxWidth: 540 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#C99A45", marginBottom: 8 }}>
              GoldenGifts Private Concierge
            </div>
            <h2 style={{ fontSize: 28, color: "#FFF8F1", marginBottom: 8 }}>
              Receive Seasonal Lookbooks &amp; Bespoke Corporate Privilege Offers
            </h2>
            <p style={{ color: "rgba(255, 248, 241, 0.8)", fontSize: 14, lineHeight: 1.65, margin: 0 }}>
              Join discerning gift buyers and executive teams receiving early access to festive
              editions and bulk gifting guides.
            </p>
          </div>
          <form className="gg-newsletter-form" onSubmit={handleNewsletter}>
            <input
              type="email"
              required
              placeholder="Enter your email address..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-gold">
              Join List
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
