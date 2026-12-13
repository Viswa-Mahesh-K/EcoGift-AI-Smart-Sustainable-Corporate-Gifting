import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import { getProductMerchandising, resolveProductImage } from "../utils/productVisuals";

export default function ProductCard({ product, onAddToHamper }) {
  const { addToCart, setCartItemQuantity, toggleWishlist, isWishlisted, showToast } = useStore();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickQty, setQuickQty] = useState(1);

  if (!product) return null;

  const {
    id,
    name,
    brand,
    price,
    category = "Curated Gift",
    description = "Thoughtfully curated luxury gift crafted with refined materials.",
    ecoFriendly = true,
    stock
  } = product;

  const imageSrc = resolveProductImage(product);
  const { discountPercent, compareAtPrice, rating, reviewCount } =
    getProductMerchandising(product);
  const liked = isWishlisted(id);

  const handlePrimaryAction = () => {
    addToCart({ ...product, image: imageSrc }, 1);
    if (typeof onAddToHamper === "function") {
      onAddToHamper(product);
    }
  };

  const handleQuickQtyAutoAdd = (val) => {
    setQuickQty(val);
    const num = Math.floor(Number(val));
    if (!val || !Number.isFinite(num) || num < 1) return;
    const res = setCartItemQuantity({ ...product, image: imageSrc }, num);
    if (!res?.ok && res?.error) {
      showToast(res.error, "error");
    }
  };

  return (
    <>
      <style>{`
        .gg-product-card {
          background: #FFFFFF;
          border: 1px solid #EADBC8;
          border-radius: 18px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 4px 16px rgba(11, 56, 41, 0.04);
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }

        .gg-product-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 14px 30px rgba(11, 56, 41, 0.09);
          border-color: rgba(201, 154, 69, 0.65);
        }

        .gg-card-media {
          position: relative;
          aspect-ratio: 4 / 3;
          background: #F7EFE5;
          overflow: hidden;
          display: block;
        }

        .gg-card-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.45s ease;
        }

        .gg-product-card:hover .gg-card-media img {
          transform: scale(1.06);
        }

        .gg-card-badges {
          position: absolute;
          top: 12px;
          left: 12px;
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .gg-discount-pill {
          background: #064B35;
          color: #FFF8F1;
          border: 1px solid rgba(201, 154, 69, 0.45);
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 10.5px;
          font-weight: 700;
        }

        .gg-eco-pill {
          background: rgba(255, 248, 241, 0.92);
          color: #064B35;
          border: 1px solid #EADBC8;
          padding: 4px 9px;
          border-radius: 999px;
          font-size: 10.5px;
          font-weight: 600;
        }

        .gg-wish-btn {
          position: absolute;
          top: 12px;
          right: 12px;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1px solid #EADBC8;
          background: rgba(255, 248, 241, 0.94);
          display: grid;
          place-items: center;
          font-size: 15px;
          cursor: pointer;
          transition: transform 0.2s ease, border-color 0.2s ease;
        }

        .gg-wish-btn:hover {
          transform: scale(1.08);
          border-color: #C99A45;
        }

        .gg-wish-btn.liked {
          background: #FFF8F1;
          border-color: #C99A45;
        }

        .gg-quick-btn {
          position: absolute;
          bottom: 10px;
          right: 10px;
          padding: 5px 11px;
          border-radius: 999px;
          border: 1px solid rgba(201, 154, 69, 0.5);
          background: rgba(11, 56, 41, 0.88);
          color: #FFF8F1;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          opacity: 0;
          transform: translateY(4px);
          transition: opacity 0.22s ease, transform 0.22s ease;
        }

        .gg-product-card:hover .gg-quick-btn {
          opacity: 1;
          transform: translateY(0);
        }

        .gg-card-body {
          padding: 18px;
          display: flex;
          flex-direction: column;
          flex: 1;
          background: #FFF8F1;
        }

        .gg-card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 8px;
        }

        .gg-card-cat {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #064B35;
          background: #F7EFE5;
          border: 1px solid #EADBC8;
          padding: 3px 9px;
          border-radius: 999px;
        }

        .gg-card-rating {
          font-size: 12px;
          font-weight: 700;
          color: #C99A45;
        }

        .gg-card-title {
          font-family: var(--font-display);
          font-size: 18px;
          font-weight: 600;
          color: #252525;
          text-decoration: none;
          line-height: 1.3;
          margin-bottom: 5px;
          display: block;
        }

        .gg-card-title:hover {
          color: #064B35;
        }

        .gg-card-desc {
          font-size: 12.8px;
          color: #6e6a63;
          line-height: 1.5;
          margin-bottom: 14px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .gg-card-price-row {
          display: flex;
          align-items: baseline;
          gap: 8px;
          margin-top: auto;
          margin-bottom: 14px;
        }

        .gg-price-now {
          font-family: var(--font-display);
          font-size: 21px;
          font-weight: 700;
          color: #064B35;
        }

        .gg-price-old {
          font-size: 13px;
          color: #8f887d;
          text-decoration: line-through;
        }

        .gg-stock-hint {
          margin-left: auto;
          font-size: 11px;
          font-weight: 600;
          color: #064B35;
        }

        .gg-card-actions {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 8px;
        }

        .gg-card-actions .btn {
          padding: 9px 14px;
          font-size: 12.8px;
        }

        .gg-qv-overlay {
          position: fixed;
          inset: 0;
          z-index: 2500;
          background: rgba(11, 56, 41, 0.55);
          backdrop-filter: blur(4px);
          display: grid;
          place-items: center;
          padding: 20px;
        }

        .gg-qv-modal {
          width: 100%;
          max-width: 720px;
          background: #FFF8F1;
          border: 1px solid #C99A45;
          border-radius: 22px;
          overflow: hidden;
          display: grid;
          grid-template-columns: 1fr 1.1fr;
          box-shadow: 0 24px 60px rgba(11, 56, 41, 0.25);
        }

        @media (max-width: 680px) {
          .gg-qv-modal {
            grid-template-columns: 1fr;
          }
          .gg-quick-btn {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>

      <article className="gg-product-card">
        <div style={{ position: "relative" }}>
          <Link to={`/products/${id}`} className="gg-card-media">
            <img src={imageSrc} alt={name} loading="lazy" />
          </Link>

          <div className="gg-card-badges">
            <span className="gg-discount-pill">-{discountPercent}%</span>
            {ecoFriendly && <span className="gg-eco-pill">Artisan Eco</span>}
          </div>

          <button
            type="button"
            className={`gg-wish-btn ${liked ? "liked" : ""}`}
            onClick={() => toggleWishlist(product)}
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          >
            {liked ? "♥" : "♡"}
          </button>

          <button
            type="button"
            className="gg-quick-btn"
            onClick={() => setQuickViewOpen(true)}
          >
            Quick View
          </button>
        </div>

        <div className="gg-card-body">
          <div className="gg-card-meta">
            <span className="gg-card-cat">{category}</span>
            <span className="gg-card-rating">
              ★ {rating} ({reviewCount})
            </span>
          </div>

          <Link to={`/products/${id}`} className="gg-card-title">
            {name}
          </Link>
          {brand && (
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6e6a63", marginBottom: 4 }}>
              Atelier: {brand}
            </div>
          )}

          <p className="gg-card-desc">{description}</p>

          <div className="gg-card-price-row">
            <span className="gg-price-now">
              ₹{Number(price || 0).toLocaleString("en-IN")}
            </span>
            <span className="gg-price-old">
              ₹{compareAtPrice.toLocaleString("en-IN")}
            </span>
            {stock !== undefined && (
              <span className="gg-stock-hint">{stock} left</span>
            )}
          </div>

          <div className="gg-card-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handlePrimaryAction}
            >
              Add to Cart
            </button>
            <Link to={`/products/${id}`} className="btn btn-outline">
              Details
            </Link>
          </div>
        </div>
      </article>

      {quickViewOpen && (
        <div className="gg-qv-overlay" onClick={() => setQuickViewOpen(false)}>
          <div className="gg-qv-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ background: "#F7EFE5", minHeight: 280 }}>
              <img
                src={imageSrc}
                alt={name}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </div>
            <div style={{ padding: 26, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="gg-card-cat">{category}</span>
                <button
                  type="button"
                  onClick={() => setQuickViewOpen(false)}
                  style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#252525" }}
                >
                  ✕
                </button>
              </div>
              <h3 style={{ fontSize: 24, color: "#064B35" }}>{name}</h3>
              <div style={{ fontSize: 13, color: "#C99A45", fontWeight: 700 }}>
                ★ {rating} ({reviewCount} reviews) {stock !== undefined ? `· ${stock} in stock` : ""}
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#525252", margin: 0 }}>{description}</p>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4 }}>
                <strong style={{ fontSize: 24, color: "#102038", fontFamily: "var(--font-display)" }}>
                  ₹{Number(price || 0).toLocaleString("en-IN")}
                </strong>
                <span className="gg-price-old">₹{compareAtPrice.toLocaleString("en-IN")}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 12px", borderRadius: 10, background: "#FAF7F2", border: "1px solid #E5DDD0" }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#102038" }}>
                  Required Qty (Auto-Sync):
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="number"
                    min="1"
                    max={stock ?? 9999}
                    value={quickQty}
                    onChange={(e) => handleQuickQtyAutoAdd(e.target.value)}
                    style={{ width: 76, padding: "6px 8px", borderRadius: 8, border: "1px solid #C8A45D", fontWeight: 700 }}
                  />
                  <strong style={{ fontSize: 13, color: "#102038" }}>
                    ₹{(Number(price || 0) * Math.max(1, Number(quickQty) || 1)).toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: "auto", paddingTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    handlePrimaryAction();
                    setQuickViewOpen(false);
                  }}
                >
                  Add to Cart
                </button>
                <Link to={`/products/${id}`} className="btn btn-outline" onClick={() => setQuickViewOpen(false)}>
                  Full Details →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
