import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/storeContextValue";
import productService from "../services/productService";

const FEATURE_HIGHLIGHTS = [
  {
    icon: "📦",
    title: "Bulk Orders Made Easy",
    desc: "Seamless tiered pricing (5%–12% off), stock reservation, and automated GST quotations."
  },
  {
    icon: "✨",
    title: "Brand Customization",
    desc: "Custom gift boxes, silk ribbons, corporate logo engraving, and personalized greeting cards."
  },
  {
    icon: "🏆",
    title: "Premium Quality",
    desc: "Curated, admin-vetted sustainable gifts crafted from bamboo, copper, organic cotton, and cork."
  },
  {
    icon: "🚚",
    title: "Nationwide Delivery",
    desc: "Reliable pan-India corporate fulfillment with consolidated eco-packaging and live tracking."
  }
];

const SHOP_CATEGORIES = [
  {
    title: "Executive Deskware",
    subtitle: "Bamboo organizers, recycled leather & wireless essentials",
    image: "/images/electronics-desk.jpg",
    link: "/products?category=Eco+Deskware"
  },
  {
    title: "Reusable Drinkware",
    subtitle: "Insulated steel flasks, copper carafes & artisan mugs",
    image: "/images/drinkware-flask.jpg",
    link: "/products?category=Reusable+Drinkware"
  },
  {
    title: "Luxury Gift Hampers",
    subtitle: "Silk-ribboned celebration boxes for leadership & clients",
    image: "/images/hero-hamper.jpg",
    link: "/products?category=Gift+Hampers"
  },
  {
    title: "Organic Wellness",
    subtitle: "Herbal teas, botanical soy candles & calm self-care sets",
    image: "/images/beauty-wellness.jpg",
    link: "/products?category=Beauty+%26+Wellness"
  },
  {
    title: "Recycled Stationery",
    subtitle: "FSC-certified notebooks, seed paper & brass pens",
    image: "/images/stationery-notebook.jpg",
    link: "/products?category=Accessories"
  },
  {
    title: "Home & Artisanal",
    subtitle: "Handcrafted copper accents, jute totes & festive keepsakes",
    image: "/images/home-candle-copper.jpg",
    link: "/products?category=Home+Products"
  }
];

const INDUSTRIES = [
  { name: "Technology & SaaS", desc: "Remote onboarding kits & milestone recognition boxes." },
  { name: "Finance & Consulting", desc: "Executive client appreciation & year-end luxury hampers." },
  { name: "Healthcare & Pharma", desc: "Organic wellness sets & sustainable conference kits." },
  { name: "Hospitality & Real Estate", desc: "Bespoke handover keepsakes with custom monogramming." }
];

const TESTIMONIALS = [
  {
    quote:
      "Corporate Impressions streamlined our 450-employee onboarding gifting. The automated GST quotation and 3D unboxing preview impressed our entire leadership team.",
    author: "Ananya Rao",
    role: "VP People Operations, TechNova India"
  },
  {
    quote:
      "Every hamper arrived in zero-plastic kraft packaging with our brand ribbon intact. Their AI advisor helped us stay 15% under our Diwali budget.",
    author: "Vikram Sethi",
    role: "Head of Procurement, FinEdge Capital"
  },
  {
    quote:
      "Having bulk discounts, PDF quotations, and direct invoice downloads in one B2B portal saved our team weeks of back-and-forth.",
    author: "Meera Krishnan",
    role: "Director of Partnerships, Zenith Bio"
  }
];

export default function Home() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBudget, setAiBudget] = useState("2500");
  const [aiQty, setAiQty] = useState("50");
  const [email, setEmail] = useState("");
  const { showToast } = useStore();

  useEffect(() => {
    productService
      .getAllProducts({ limit: 16 })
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

  const signaturePicks = products.slice(0, 4);
  const ecoProducts = products
    .filter((p) => p.isEcoFriendly !== false)
    .sort((a, b) => (b.sustainabilityScore || 0) - (a.sustainabilityScore || 0))
    .slice(0, 4);

  const handleQuickAiSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (aiPrompt.trim()) params.set("q", aiPrompt.trim());
    if (aiBudget) params.set("budget", aiBudget);
    if (aiQty) params.set("recipients", aiQty);
    navigate(`/recommendations?${params.toString()}`);
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast("Subscribed to the Corporate Impressions Lookbook & B2B Catalog.", "success");
    setEmail("");
  };

  return (
    <>
      <style>{`
        .ci-hero {
          background:
            radial-gradient(circle at 86% 24%, rgba(200, 164, 93, 0.14), transparent 44%),
            linear-gradient(180deg, #FFFDF9 0%, #FAF7F2 100%);
          padding: 58px 5% 74px;
          border-bottom: 1px solid #E5DDD0;
        }

        .ci-hero-inner {
          max-width: 1320px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.05fr 1fr;
          gap: 54px;
          align-items: center;
        }

        .ci-hero-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 999px;
          background: #F3EDE2;
          border: 1px solid rgba(200, 164, 93, 0.55);
          color: #102038;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-bottom: 20px;
        }

        .ci-hero-title {
          font-family: var(--font-display);
          font-size: clamp(38px, 4.6vw, 60px);
          font-weight: 700;
          line-height: 1.08;
          color: #102038;
          margin-bottom: 20px;
        }

        .ci-hero-title em {
          font-style: italic;
          color: #9E7B3B;
          font-weight: 600;
        }

        .ci-hero-sub {
          color: #4B5565;
          font-size: 16px;
          line-height: 1.75;
          max-width: 540px;
          margin-bottom: 28px;
        }

        .ci-hero-ctas {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 34px;
        }

        .ci-hero-metrics {
          display: grid;
          grid-template-columns: repeat(3, minmax(110px, 1fr));
          gap: 14px;
          max-width: 540px;
        }

        .ci-hero-stat {
          background: #FFFFFF;
          border: 1px solid #E5DDD0;
          border-radius: 12px;
          padding: 14px 16px;
          box-shadow: var(--shadow-sm);
        }

        .ci-hero-stat strong {
          display: block;
          font-family: var(--font-display);
          font-size: 22px;
          color: #102038;
        }

        .ci-hero-stat span {
          font-size: 12px;
          color: #6E7480;
        }

        .ci-hero-visual {
          position: relative;
        }

        .ci-hero-frame {
          border-radius: 22px;
          overflow: hidden;
          border: 1.5px solid rgba(200, 164, 93, 0.55);
          box-shadow: 0 26px 56px rgba(16, 32, 56, 0.14);
          aspect-ratio: 5 / 4;
          background: #F3EDE2;
        }

        .ci-hero-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.6s ease;
        }

        .ci-hero-visual:hover .ci-hero-frame img {
          transform: scale(1.03);
        }

        .ci-hero-badge-card {
          position: absolute;
          bottom: -18px;
          left: 24px;
          right: 24px;
          max-width: 400px;
          background: #FFFDF9;
          border: 1px solid #C8A45D;
          border-radius: 14px;
          padding: 14px 18px;
          box-shadow: 0 14px 34px rgba(16, 32, 56, 0.16);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          text-decoration: none;
        }

        /* Feature Highlights Strip */
        .ci-highlights-wrap {
          max-width: 1320px;
          margin: 0 auto;
          padding: 40px 5% 0;
        }

        .ci-highlights-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }

        .ci-highlight-card {
          background: #FFFFFF;
          border: 1px solid #E5DDD0;
          border-radius: 16px;
          padding: 22px 20px;
          box-shadow: var(--shadow-sm);
          transition: transform 0.25s ease, border-color 0.25s ease;
        }

        .ci-highlight-card:hover {
          transform: translateY(-3px);
          border-color: #C8A45D;
        }

        .ci-highlight-icon {
          width: 42px;
          height: 42px;
          border-radius: 10px;
          background: #F3EDE2;
          border: 1px solid rgba(200, 164, 93, 0.45);
          display: grid;
          place-items: center;
          font-size: 19px;
          margin-bottom: 12px;
        }

        .ci-highlight-card h3 {
          font-size: 18px;
          color: #102038;
          margin-bottom: 6px;
        }

        .ci-highlight-card p {
          margin: 0;
          font-size: 13px;
          line-height: 1.55;
          color: #6E7480;
        }

        .ci-section {
          max-width: 1320px;
          margin: 0 auto;
          padding: 64px 5% 0;
        }

        .ci-section-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 28px;
        }

        .ci-eyebrow {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: #9E7B3B;
          margin-bottom: 6px;
        }

        .ci-section-title {
          font-family: var(--font-display);
          font-size: clamp(26px, 3vw, 36px);
          color: #102038;
        }

        .ci-collections-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .ci-collection-card {
          background: #FFFFFF;
          border: 1px solid #E5DDD0;
          border-radius: 16px;
          overflow: hidden;
          text-decoration: none;
          display: flex;
          flex-direction: column;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }

        .ci-collection-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 14px 30px rgba(16, 32, 56, 0.08);
          border-color: #C8A45D;
        }

        .ci-collection-img {
          aspect-ratio: 16 / 10;
          overflow: hidden;
          background: #F3EDE2;
        }

        .ci-collection-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .ci-collection-card:hover .ci-collection-img img {
          transform: scale(1.06);
        }

        .ci-collection-body {
          padding: 18px 20px;
          background: #FFFDF9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex: 1;
        }

        .ci-collection-body h3 {
          font-family: var(--font-display);
          font-size: 19px;
          color: #102038;
          margin-bottom: 4px;
        }

        .ci-collection-body p {
          margin: 0;
          font-size: 13px;
          color: #6E7480;
          line-height: 1.45;
        }

        .ci-collection-arrow {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #F3EDE2;
          border: 1px solid #E5DDD0;
          color: #9E7B3B;
          display: grid;
          place-items: center;
          font-weight: 700;
          flex-shrink: 0;
        }

        .ci-product-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .ci-ai-band {
          background: #102038;
          color: #FAF7F2;
          border: 1px solid rgba(200, 164, 93, 0.45);
          border-radius: 22px;
          padding: 40px 42px;
          box-shadow: var(--shadow-lg);
        }

        .ci-ai-form {
          display: grid;
          grid-template-columns: 2fr 1fr 0.9fr auto;
          gap: 12px;
          margin-top: 22px;
        }

        .ci-ai-input {
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid rgba(200, 164, 93, 0.45);
          background: rgba(255, 253, 249, 0.1);
          color: #FAF7F2;
          font-size: 14px;
        }

        .ci-ai-input::placeholder {
          color: rgba(243, 237, 226, 0.7);
        }

        .ci-atelier-card {
          background: #F3EDE2;
          border: 1px solid #E5DDD0;
          border-radius: 22px;
          padding: 40px 42px;
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 32px;
          align-items: center;
        }

        .ci-atelier-card img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 16px;
          border: 1px solid rgba(200, 164, 93, 0.5);
        }

        .ci-bulk-grid {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 24px;
          align-items: stretch;
        }

        .ci-bulk-card {
          background: #FFFFFF;
          border: 1px solid #E5DDD0;
          border-radius: 20px;
          padding: 34px;
          box-shadow: var(--shadow-sm);
        }

        .ci-tier-list {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin: 20px 0 24px;
        }

        .ci-tier {
          background: #FAF7F2;
          border: 1px solid #E5DDD0;
          border-radius: 12px;
          padding: 14px;
          text-align: center;
        }

        .ci-tier strong {
          display: block;
          font-family: var(--font-display);
          font-size: 22px;
          color: #9E7B3B;
        }

        .ci-industries-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }

        .ci-industry-pill {
          background: #FAF7F2;
          border: 1px solid #E5DDD0;
          border-radius: 12px;
          padding: 14px 16px;
        }

        .ci-testimonials-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .ci-testimonial {
          background: #FFFFFF;
          border: 1px solid #E5DDD0;
          border-radius: 18px;
          padding: 26px;
          box-shadow: var(--shadow-sm);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .ci-newsletter-box {
          background: #102038;
          color: #FAF7F2;
          border: 1px solid rgba(200, 164, 93, 0.45);
          border-radius: 22px;
          padding: 40px 42px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 24px;
        }

        .ci-newsletter-form {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          min-width: 300px;
        }

        .ci-newsletter-form input {
          flex: 1;
          min-width: 220px;
          padding: 12px 16px;
          border-radius: 10px;
          border: 1px solid rgba(200, 164, 93, 0.45);
          background: #FFFDF9;
          color: #1B2330;
          font-size: 14px;
        }

        @media (max-width: 1100px) {
          .ci-highlights-grid,
          .ci-product-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .ci-collections-grid,
          .ci-testimonials-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .ci-ai-form {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 860px) {
          .ci-hero-inner,
          .ci-atelier-card,
          .ci-bulk-grid {
            grid-template-columns: 1fr;
          }
          .ci-highlights-grid,
          .ci-collections-grid,
          .ci-product-grid,
          .ci-testimonials-grid,
          .ci-ai-form,
          .ci-tier-list,
          .ci-industries-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* 5-8. HERO SECTION */}
      <section className="ci-hero">
        <div className="ci-hero-inner">
          <div>
            <span className="ci-hero-kicker">✦ Corporate Impressions Atelier</span>
            <h1 className="ci-hero-title">
              Thoughtful Gifts. <em>Strong</em> Impressions.
            </h1>
            <p className="ci-hero-sub">
              An AI-powered sustainable B2B corporate gifting platform designed for executive teams,
              client appreciation, and bulk employee milestones — featuring instant GST quotations,
              custom hampers, and interactive 3D unboxing.
            </p>

            <div className="ci-hero-ctas">
              <Link to="/products" className="btn btn-primary">
                Explore Corporate Gifts →
              </Link>
              <Link to="/hamper-builder" className="btn btn-gold">
                Custom Hamper Builder
              </Link>
              <Link to="/recommendations" className="btn btn-outline">
                AI Gift Advisor ✦
              </Link>
            </div>

            <div className="ci-hero-metrics">
              <div className="ci-hero-stat">
                <strong>5% – 12%</strong>
                <span>Automated Bulk Tiers</span>
              </div>
              <div className="ci-hero-stat">
                <strong>3D</strong>
                <span>Fullscreen Unboxing</span>
              </div>
              <div className="ci-hero-stat">
                <strong>100%</strong>
                <span>Eco-Vetted Catalog</span>
              </div>
            </div>
          </div>

          <div className="ci-hero-visual">
            <div className="ci-hero-frame">
              <img
                src="/images/hero-hamper.jpg"
                alt="Corporate Impressions luxury corporate gift hamper"
              />
            </div>
            <Link to="/3d-unboxing" className="ci-hero-badge-card">
              <div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#9E7B3B"
                  }}
                >
                  Interactive 3D Studio
                </div>
                <strong
                  style={{
                    fontSize: 15,
                    color: "#102038",
                    fontFamily: "var(--font-display)"
                  }}
                >
                  Preview Custom Box &amp; Ribbon in 3D
                </strong>
              </div>
              <span className="btn btn-primary btn-sm">▶ Play</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 9. FEATURE HIGHLIGHTS */}
      <section className="ci-highlights-wrap">
        <div className="ci-highlights-grid">
          {FEATURE_HIGHLIGHTS.map((item) => (
            <div key={item.title} className="ci-highlight-card">
              <div className="ci-highlight-icon">{item.icon}</div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. SHOP BY CATEGORY */}
      <section className="ci-section">
        <div className="ci-section-head">
          <div>
            <div className="ci-eyebrow">Curated Corporate Collections</div>
            <h2 className="ci-section-title">Shop by Category</h2>
          </div>
          <Link to="/products" className="btn btn-outline">
            Explore Full Catalogue →
          </Link>
        </div>

        <div className="ci-collections-grid">
          {SHOP_CATEGORIES.map((col) => (
            <Link key={col.title} to={col.link} className="ci-collection-card">
              <div className="ci-collection-img">
                <img src={col.image} alt={col.title} loading="lazy" />
              </div>
              <div className="ci-collection-body">
                <div>
                  <h3>{col.title}</h3>
                  <p>{col.subtitle}</p>
                </div>
                <span className="ci-collection-arrow">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 11. OUR SIGNATURE PICKS */}
      <section className="ci-section">
        <div className="ci-section-head">
          <div>
            <div className="ci-eyebrow">Distinguished Executive Selection</div>
            <h2 className="ci-section-title">Our Signature Picks</h2>
          </div>
          <Link to="/products" className="btn btn-primary">
            View All Gifts
          </Link>
        </div>

        {loading ? (
          <div className="ci-product-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: 340 }} />
            ))}
          </div>
        ) : (
          <div className="ci-product-grid">
            {signaturePicks.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 12. SUSTAINABLE AND ECO-FRIENDLY GIFTS */}
      <section id="resources" className="ci-section">
        <div className="ci-section-head">
          <div>
            <div className="ci-eyebrow">ESG &amp; Zero-Plastic Certified</div>
            <h2 className="ci-section-title">Sustainable and Eco-Friendly Gifts</h2>
          </div>
          <Link to="/products?eco=true" className="btn btn-outline">
            Shop Eco Collection →
          </Link>
        </div>

        {loading ? (
          <div className="ci-product-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: 340 }} />
            ))}
          </div>
        ) : (
          <div className="ci-product-grid">
            {ecoProducts.map((product) => (
              <ProductCard key={`eco-${product.id}`} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 13. AI-POWERED GIFT RECOMMENDATIONS */}
      <section id="solutions" className="ci-section">
        <div className="ci-ai-band">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
            <div style={{ maxWidth: 680 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  color: "#C8A45D",
                  marginBottom: 8
                }}
              >
                ✦ Intelligent Curation Engine
              </div>
              <h2 style={{ fontSize: "clamp(26px, 3vw, 36px)", color: "#FFFDF9", marginBottom: 10 }}>
                AI-Powered Gift Recommendations
              </h2>
              <p style={{ color: "rgba(243, 237, 226, 0.82)", fontSize: 15, lineHeight: 1.7, margin: 0 }}>
                Match your budget, occasion, recipient count, and sustainability goals against live
                verified inventory — never generic placeholders.
              </p>
            </div>
            <Link to="/recommendations" className="btn btn-gold">
              Open Full AI Advisor →
            </Link>
          </div>

          <form className="ci-ai-form" onSubmit={handleQuickAiSearch}>
            <input
              className="ci-ai-input"
              placeholder="e.g. Eco-friendly bamboo welcome kit for new hires..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <input
              className="ci-ai-input"
              type="number"
              min="100"
              placeholder="Budget / unit (₹)"
              value={aiBudget}
              onChange={(e) => setAiBudget(e.target.value)}
            />
            <input
              className="ci-ai-input"
              type="number"
              min="1"
              placeholder="Qty"
              value={aiQty}
              onChange={(e) => setAiQty(e.target.value)}
            />
            <button type="submit" className="btn btn-gold">
              Get AI Matches ✦
            </button>
          </form>
        </div>
      </section>

      {/* 14. CUSTOM HAMPER CREATION */}
      <section className="ci-section">
        <div className="ci-atelier-card">
          <div>
            <span className="pill-badge" style={{ marginBottom: 14 }}>
              Bespoke Hamper Studio &amp; 3D Unboxing
            </span>
            <h2 style={{ fontSize: "clamp(26px, 3vw, 36px)", color: "#102038", marginBottom: 12 }}>
              Custom Hamper Creation &amp; Interactive 3D Presentation
            </h2>
            <p style={{ color: "#4B5565", fontSize: 15, lineHeight: 1.7, marginBottom: 22 }}>
              Combine multiple sustainable items into branded corporate hampers, customize gift box
              and silk ribbon colours, write a personalized greeting card, and preview the unboxing
              in fullscreen 3D before payment or quotation.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link to="/hamper-builder" className="btn btn-primary">
                Build Custom Hamper
              </Link>
              <Link to="/3d-unboxing" className="btn btn-outline">
                Launch 3D Unboxing ▶
              </Link>
            </div>
          </div>
          <img src="/images/watches-chrono.jpg" alt="Custom corporate hamper curation" />
        </div>
      </section>

      {/* 15. CORPORATE BULK ORDERING + INDUSTRIES */}
      <section id="industries" className="ci-section">
        <div className="ci-bulk-grid">
          <div className="ci-bulk-card">
            <div className="ci-eyebrow">Enterprise Procurement</div>
            <h2 style={{ fontSize: "clamp(24px, 2.8vw, 32px)", marginBottom: 10 }}>
              Corporate Bulk Ordering &amp; Automated Quotations
            </h2>
            <p style={{ color: "#4B5565", fontSize: 14.5, lineHeight: 1.7 }}>
              Enter exact quantities on any product or hamper for automatic cart sync, tiered bulk
              discounts, instant GST quotations, PDF downloads, and tax invoice generation.
            </p>

            <div className="ci-tier-list">
              <div className="ci-tier">
                <strong>5% OFF</strong>
                <span style={{ fontSize: 12, color: "#6E7480" }}>20 – 49 Units</span>
              </div>
              <div className="ci-tier">
                <strong>8% OFF</strong>
                <span style={{ fontSize: 12, color: "#6E7480" }}>50 – 99 Units</span>
              </div>
              <div className="ci-tier">
                <strong>12% OFF</strong>
                <span style={{ fontSize: 12, color: "#6E7480" }}>100+ Units</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link to="/products" className="btn btn-primary">
                Order Bulk Corporate Gifts →
              </Link>
              <Link to="/register/seller" className="btn btn-outline">
                Partner as a Seller
              </Link>
            </div>
          </div>

          <div id="about" className="ci-bulk-card" style={{ background: "#FFFDF9" }}>
            <div className="ci-eyebrow">Industries We Serve</div>
            <h2 style={{ fontSize: 24, marginBottom: 14 }}>Built for Modern Enterprises</h2>
            <div className="ci-industries-grid">
              {INDUSTRIES.map((ind) => (
                <div key={ind.name} className="ci-industry-pill">
                  <strong style={{ display: "block", color: "#102038", fontSize: 14.5, marginBottom: 4 }}>
                    {ind.name}
                  </strong>
                  <span style={{ fontSize: 12.5, color: "#6E7480", lineHeight: 1.45 }}>{ind.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 16. CUSTOMER TESTIMONIALS & CONCIERGE LOOKBOOK */}
      <section className="ci-section">
        <div className="ci-section-head">
          <div>
            <div className="ci-eyebrow">Client Voices</div>
            <h2 className="ci-section-title">Trusted by Corporate Teams</h2>
          </div>
        </div>

        <div className="ci-testimonials-grid">
          {TESTIMONIALS.map((t) => (
            <article key={t.author} className="ci-testimonial">
              <div>
                <div style={{ color: "#C8A45D", fontSize: 15, marginBottom: 12 }}>★★★★★</div>
                <p style={{ color: "#4B5565", fontSize: 14, lineHeight: 1.7, margin: "0 0 18px" }}>
                  “{t.quote}”
                </p>
              </div>
              <div>
                <strong style={{ display: "block", color: "#102038", fontSize: 14.5 }}>{t.author}</strong>
                <span style={{ fontSize: 12.5, color: "#6E7480" }}>{t.role}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="ci-section" style={{ paddingBottom: 72 }}>
        <div className="ci-newsletter-box">
          <div style={{ maxWidth: 540 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "#C8A45D",
                marginBottom: 8
              }}
            >
              Corporate Impressions Concierge
            </div>
            <h2 style={{ fontSize: 28, color: "#FFFDF9", marginBottom: 8 }}>
              Receive Seasonal Corporate Lookbooks &amp; Bulk Privilege Rates
            </h2>
            <p style={{ color: "rgba(243, 237, 226, 0.8)", fontSize: 14, lineHeight: 1.65, margin: 0 }}>
              Subscribe for quarterly ESG gifting guides, executive hamper editions, and enterprise
              quotation previews.
            </p>
          </div>
          <form className="ci-newsletter-form" onSubmit={handleNewsletter}>
            <input
              type="email"
              required
              placeholder="Enter your corporate email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-gold">
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
