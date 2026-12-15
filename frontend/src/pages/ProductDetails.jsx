import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/storeContextValue";
import aiEcosystemService from "../services/aiEcosystemService";
import productService from "../services/productService";
import {
  getProductMerchandising,
  resolveProductGallery,
  resolveProductImage
} from "../utils/productVisuals";
import { getTodayDateInputMin, validateDeliveryDateValue } from "../utils/dateFormat";

const SAMPLE_REVIEWS = [
  {
    author: "Ananya Rao — HR Lead, TechNova",
    rating: 5,
    comment: "Ordered 120 units for our annual onboarding cohort. Premium finish and zero-plastic packaging."
  },
  {
    author: "Vikram Sethi — Procurement Head",
    rating: 5,
    comment: "Smooth quotation approval and reliable stock reservation. Our clients loved the unboxing."
  }
];

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cart, deliveryDate, setDeliveryDate, addToCart, setCartItemQuantity, toggleWishlist, isWishlisted } = useStore();

  const [product, setProduct] = useState(null);
  const [sustainability, setSustainability] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [autoQtyInput, setAutoQtyInput] = useState("");
  const [autoFeedback, setAutoFeedback] = useState("");
  const [qtyError, setQtyError] = useState("");
  const [loadedId, setLoadedId] = useState(null);
  const [error, setError] = useState("");
  const autoTimerRef = useRef(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      productService.getProductById(id),
      productService.getAllProducts({ limit: 8 }),
      aiEcosystemService.getProductSustainability(id).catch(() => null)
    ])
      .then(([detailRes, allRes, susRes]) => {
        if (!active) return;
        const prod = detailRes.data || detailRes.product || detailRes;
        setProduct(prod);
        setSustainability(susRes?.sustainability || null);
        setActiveImage(resolveProductImage(prod));
        setQuantity(1);
        setAutoQtyInput("");
        setAutoFeedback("");
        setQtyError("");
        setError("");

        const allData = allRes.data;
        const list = Array.isArray(allData) ? allData : allData?.products || [];
        setRelated(list.filter((item) => item.id !== prod.id).slice(0, 4));
      })
      .catch(() => {
        if (!active) return;
        setError("Product not found.");
      })
      .finally(() => {
        if (active) setLoadedId(id);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const loading = loadedId !== id;

  if (loading) {
    return (
      <main className="page-shell">
        <div className="skeleton" style={{ height: 460 }} />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="page-shell">
        <div className="alert-banner alert-error">{error || "Product not found."}</div>
        <Link to="/products" className="btn btn-primary">
          ← Back to Catalog
        </Link>
      </main>
    );
  }

  const gallery = resolveProductGallery(product);
  const { discountPercent, compareAtPrice, rating, reviewCount } =
    getProductMerchandising(product);
  const liked = isWishlisted(product.id);
  const maxStock = Number(product.availableStock ?? product.stock ?? 0);
  const unitPrice = Number(product.effectivePrice ?? product.price) || 0;
  const currentCartItem = cart.find((item) => item.id === product.id && !item.customizationId);

  const commitAutoQuantity = (rawVal) => {
    const trimmed = String(rawVal ?? "").trim();
    if (!trimmed) {
      setQtyError("");
      setAutoFeedback("");
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setQtyError("Please enter a valid quantity of at least 1 unit.");
      setAutoFeedback("");
      return;
    }
    if (maxStock <= 0) {
      setQtyError("This product is currently out of stock.");
      setAutoFeedback("");
      return;
    }
    if (parsed > maxStock) {
      setQtyError(`Cannot exceed available stock (${maxStock} units).`);
      setAutoFeedback("");
      return;
    }
    setQtyError("");
    setQuantity(parsed);
    const res = setCartItemQuantity(
      { ...product, image: resolveProductImage(product) },
      parsed
    );
    if (res?.ok) {
      setAutoFeedback(
        `✓ Automatically updated cart to ${parsed} unit(s) — Total ₹${(unitPrice * parsed).toLocaleString("en-IN")}`
      );
    } else if (res?.error) {
      setQtyError(res.error);
    }
  };

  const handleAutoQtyChange = (e) => {
    const val = e.target.value;
    setAutoQtyInput(val);
    setQtyError("");
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (!val.trim()) {
      setAutoFeedback("");
      return;
    }
    const num = Number(val);
    if (Number.isInteger(num) && num >= 1) {
      setQuantity(num);
    }
    autoTimerRef.current = setTimeout(() => {
      commitAutoQuantity(val);
    }, 500);
  };

  const handleAddToCart = () => {
    setQtyError("");
    const parsed = Math.floor(Number(quantity));
    if (!Number.isFinite(parsed) || parsed < 1) {
      setQtyError("Quantity must be at least 1.");
      return;
    }
    if (parsed > maxStock) {
      setQtyError(`Maximum available stock is ${maxStock} units.`);
      return;
    }
    addToCart({ ...product, image: resolveProductImage(product) }, parsed);
  };

  const handleBuyNow = () => {
    setQtyError("");
    const parsed = Math.floor(Number(quantity));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > maxStock) {
      setQtyError(`Enter a quantity between 1 and ${maxStock}.`);
      return;
    }
    if (deliveryDate) {
      const dateErr = validateDeliveryDateValue(deliveryDate);
      if (dateErr) {
        setQtyError(dateErr);
        return;
      }
    }
    const ok = addToCart({ ...product, image: resolveProductImage(product) }, parsed);
    if (ok) navigate("/cart");
  };

  return (
    <main className="page-shell">
      <style>{`
        .pd-breadcrumb {
          display: flex;
          gap: 8px;
          align-items: center;
          font-size: 13px;
          color: var(--text-subtle);
          margin-bottom: 22px;
        }

        .pd-breadcrumb a {
          color: var(--electric-blue);
          text-decoration: none;
          font-weight: 700;
        }

        .pd-grid {
          display: grid;
          grid-template-columns: 1.05fr 1fr;
          gap: 40px;
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 28px;
          padding: 32px;
          box-shadow: var(--shadow-md);
          margin-bottom: 48px;
        }

        .pd-main-img {
          border-radius: 20px;
          overflow: hidden;
          aspect-ratio: 4 / 3;
          background: var(--lavender-bg);
          margin-bottom: 14px;
        }

        .pd-main-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.45s ease;
        }

        .pd-main-img:hover img {
          transform: scale(1.05);
        }

        .pd-thumbs {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
        }

        .pd-thumb-btn {
          padding: 0;
          border-radius: 12px;
          overflow: hidden;
          border: 2px solid transparent;
          background: #ffffff;
          aspect-ratio: 1 / 1;
          cursor: pointer;
          transition: border-color 0.2s ease, transform 0.2s ease;
        }

        .pd-thumb-btn.active {
          border-color: var(--electric-blue);
          transform: translateY(-2px);
        }

        .pd-thumb-btn img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .pd-info h1 {
          font-size: clamp(26px, 3vw, 36px);
          color: var(--navy);
          margin: 12px 0 10px;
        }

        .pd-price-box {
          display: flex;
          align-items: baseline;
          gap: 12px;
          margin: 18px 0;
          padding: 16px 18px;
          border-radius: 16px;
          background: linear-gradient(135deg, #FAF7F2, #F3EDE2);
          border: 1px solid rgba(200, 164, 93, 0.35);
        }

        .pd-eco-meter {
          background: var(--cream);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 14px 16px;
          margin: 18px 0;
        }

        .pd-meter-track {
          height: 8px;
          border-radius: 999px;
          background: #e2e8f0;
          overflow: hidden;
          margin-top: 8px;
        }

        .pd-meter-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #102038, #C8A45D);
        }

        .pd-qty-row {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          margin: 22px 0;
        }

        .pd-qty-stepper {
          display: inline-flex;
          align-items: center;
          border: 1.5px solid var(--border);
          border-radius: 12px;
          overflow: hidden;
          background: #ffffff;
        }

        .pd-qty-stepper button {
          width: 40px;
          height: 42px;
          border: none;
          background: var(--lavender-bg);
          color: var(--navy);
          font-size: 18px;
          font-weight: 800;
          cursor: pointer;
        }

        .pd-qty-stepper span {
          min-width: 46px;
          text-align: center;
          font-weight: 700;
        }

        .pd-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .pd-reviews {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 18px;
          margin-bottom: 52px;
        }

        .pd-review-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 18px;
          padding: 20px;
          box-shadow: var(--shadow-sm);
        }

        .pd-related-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        @media (max-width: 960px) {
          .pd-grid,
          .pd-reviews {
            grid-template-columns: 1fr;
          }
          .pd-related-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 560px) {
          .pd-grid {
            padding: 18px;
          }
          .pd-related-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <nav className="pd-breadcrumb">
        <Link to="/">Home</Link> / <Link to="/products">Products</Link> /{" "}
        <span>{product.name}</span>
      </nav>

      <section className="pd-grid">
        <div>
          <div className="pd-main-img">
            <img src={activeImage || gallery[0]} alt={product.name} />
          </div>
          <div className="pd-thumbs">
            {gallery.map((imgUrl, index) => (
              <button
                key={`${imgUrl}-${index}`}
                type="button"
                className={`pd-thumb-btn ${activeImage === imgUrl ? "active" : ""}`}
                onClick={() => setActiveImage(imgUrl)}
              >
                <img src={imgUrl} alt={`${product.name} preview ${index + 1}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="pd-info">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span
              className="pill-badge"
              style={{ background: "var(--lavender)", color: "var(--deep-purple)" }}
            >
              {product.category}
            </span>
            <span
              className="pill-badge"
              style={{ background: "#fff7ed", color: "#ea580c" }}
            >
              Save {discountPercent}%
            </span>
            {product.ecoFriendly && (
              <span
                className="pill-badge"
                style={{ background: "#d1fae5", color: "#065f46" }}
              >
                Eco Certified
              </span>
            )}
          </div>

          <h1>{product.name}</h1>
          <div style={{ fontSize: 14, color: "#b45309", fontWeight: 700 }}>
            {product.brand ? `${product.brand} • ` : ""}★ {rating} • {reviewCount} Verified Corporate Reviews
          </div>

          <div className="pd-price-box">
            <strong style={{ fontSize: 32, fontFamily: "var(--font-display)", color: "var(--navy)" }}>
              ₹{Number(product.price || 0).toLocaleString("en-IN")}
            </strong>
            <span style={{ fontSize: 16, color: "#94a3b8", textDecoration: "line-through" }}>
              ₹{compareAtPrice.toLocaleString("en-IN")}
            </span>
            <span style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, color: "#059669" }}>
              {product.stock ?? 0} units ready to ship
            </span>
          </div>

          <p style={{ color: "var(--text-muted)", lineHeight: 1.75, fontSize: 15 }}>
            {product.description || "Thoughtfully sourced sustainable corporate gift crafted for long-lasting everyday use."}
          </p>

          <div className="pd-eco-meter">
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700 }}>
              <span>Sustainability Score ({product.material || "Eco Materials"})</span>
              <span style={{ color: "var(--electric-blue)" }}>
                {product.sustainabilityScore || 90}/100
              </span>
            </div>
            <div className="pd-meter-track">
              <div
                className="pd-meter-fill"
                style={{ width: `${product.sustainabilityScore || 90}%` }}
              />
            </div>
            <div style={{ marginTop: 10, fontSize: 12.5, color: "var(--text-subtle)", display: "grid", gap: 4 }}>
              <div>
                <strong>Recyclable Packaging:</strong>{" "}
                {sustainability?.packagingInfo || product.packagingInfo || "100% recyclable FSC kraft box with paper cushioning"}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                {product.isReusable && <span className="pill-badge">♻ Reusable</span>}
                {product.isBiodegradable && <span className="pill-badge">🌱 Biodegradable</span>}
                {product.certification && <span className="pill-badge">✓ {product.certification}</span>}
              </div>
            </div>
          </div>

          {product.story && (
            <div style={{ padding: 14, borderRadius: 12, background: "#FAF7F2", border: "1px solid #E5DDD0", fontSize: 13.5, marginBottom: 16 }}>
              <strong>Artisan & Product Story:</strong> {product.story}
            </div>
          )}

          <div className="pd-qty-row">
            <div className="pd-qty-stepper">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            <span style={{ fontSize: 13, color: "var(--text-subtle)" }}>
              Order 20+ units to unlock 5%–12% bulk discounts · Total:{" "}
              <strong style={{ color: "var(--navy)" }}>
                ₹{(unitPrice * Math.max(1, quantity)).toLocaleString("en-IN")}
              </strong>
            </span>
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: 14,
              background: "#FAF7F2",
              border: "1px solid #E5DDD0",
              marginBottom: 18
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <label htmlFor="auto-qty-input" style={{ fontSize: 13, fontWeight: 700, color: "#102038", display: "block" }}>
                  Bulk / Required Quantity (Auto-Adds to Cart)
                </label>
                <span style={{ fontSize: 12, color: "#6E7480" }}>
                  Enter required units (e.g. 25) to automatically sync cart &amp; total price
                  {currentCartItem ? ` · Currently in cart: ${currentCartItem.quantity}` : ""}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input
                  id="auto-qty-input"
                  type="number"
                  min="1"
                  max={Math.max(1, maxStock)}
                  value={autoQtyInput}
                  onChange={handleAutoQtyChange}
                  onBlur={() => commitAutoQuantity(autoQtyInput)}
                  placeholder="e.g. 25"
                  style={{
                    width: 110,
                    padding: "9px 12px",
                    borderRadius: 10,
                    border: "1.5px solid #C8A45D",
                    background: "#FFFFFF",
                    fontWeight: 700,
                    fontSize: 14
                  }}
                />
                <strong style={{ fontSize: 15, color: "#102038", minWidth: 90, textAlign: "right" }}>
                  ₹{(unitPrice * Math.max(0, Number(autoQtyInput) || 0)).toLocaleString("en-IN")}
                </strong>
              </div>
            </div>
            {qtyError && (
              <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 700, color: "#9B2C2C" }}>
                ⚠ {qtyError}
              </div>
            )}
            {autoFeedback && !qtyError && (
              <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 700, color: "#165B3F" }}>
                {autoFeedback}
              </div>
            )}
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: 14,
              background: "#FAF7F2",
              border: "1px solid #E5DDD0",
              marginBottom: 18
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <label htmlFor="product-delivery-date" style={{ fontSize: 13, fontWeight: 700, color: "#102038", display: "block" }}>
                  When do you need this to be delivered?
                </label>
                <span style={{ fontSize: 12, color: "#6E7480" }}>
                  Select your preferred corporate delivery date (saved with your order)
                </span>
              </div>
              <input
                id="product-delivery-date"
                type="date"
                min={getTodayDateInputMin()}
                value={deliveryDate}
                onChange={(e) => {
                  setQtyError("");
                  setDeliveryDate(e.target.value);
                }}
                style={{
                  padding: "9px 12px",
                  borderRadius: 10,
                  border: "1.5px solid #C8A45D",
                  background: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: 13.5
                }}
              />
            </div>
          </div>

          <div className="pd-actions">
            <button type="button" className="btn btn-primary" onClick={handleAddToCart}>
              + Add to Cart
            </button>
            <button type="button" className="btn btn-accent" onClick={handleBuyNow}>
              Buy Now →
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => toggleWishlist(product)}
            >
              {liked ? "♥ Wishlisted" : "♡ Wishlist"}
            </button>
            <Link to={`/create-hamper?addProduct=${product.id}`} className="btn btn-navy">
              Add to Custom Hamper
            </Link>
            <Link to={`/customize/${product.id}`} className="btn btn-outline">
              Customize in 3D Studio
            </Link>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: 48 }}>
        <h2 style={{ fontSize: 24, marginBottom: 16 }}>Corporate Buyer Reviews</h2>
        <div className="pd-reviews">
          {SAMPLE_REVIEWS.map((rev) => (
            <div className="pd-review-card" key={rev.author}>
              <div style={{ color: "#f59e0b", marginBottom: 6 }}>{"★".repeat(rev.rating)}</div>
              <p style={{ color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 10 }}>
                "{rev.comment}"
              </p>
              <strong style={{ fontSize: 13 }}>{rev.author}</strong>
            </div>
          ))}
        </div>
      </section>

      {sustainability?.alternatives?.length > 0 && (
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>🌿 Sustainable Alternatives</h2>
          <div className="pd-related-grid">
            {sustainability.alternatives.map((item) => (
              <ProductCard key={`alt-${item.id}`} product={item} />
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section>
          <h2 style={{ fontSize: 24, marginBottom: 20 }}>Related Sustainable Gifts</h2>
          <div className="pd-related-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
