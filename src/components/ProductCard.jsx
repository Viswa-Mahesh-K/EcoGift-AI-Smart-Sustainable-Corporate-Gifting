import { Link } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import { getProductMerchandising, resolveProductImage } from "../utils/productVisuals";

export default function ProductCard({ product, onAddToHamper }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();

  if (!product) return null;

  const {
    id,
    name,
    brand,
    price,
    category = "Curated Gift",
    description = "Thoughtfully crafted sustainable corporate gift.",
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

  return (
    <>
      <style>{`
        .lux-product-card {
          background: #ffffff;
          border: 1px solid rgba(79, 70, 229, 0.12);
          border-radius: 20px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-sm);
          transition: transform 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease;
        }

        .lux-product-card:hover {
          transform: translateY(-6px);
          box-shadow: var(--shadow-md);
          border-color: rgba(37, 99, 235, 0.32);
        }

        .lux-card-media {
          position: relative;
          aspect-ratio: 4 / 3;
          background: linear-gradient(135deg, #f5f3ff, #fef3c7);
          overflow: hidden;
          display: block;
        }

        .lux-card-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.45s ease;
        }

        .lux-product-card:hover .lux-card-media img {
          transform: scale(1.07);
        }

        .lux-card-badges {
          position: absolute;
          top: 12px;
          left: 12px;
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .lux-discount-pill {
          background: linear-gradient(135deg, #f97316, #ea580c);
          color: #ffffff;
          padding: 5px 10px;
          border-radius: 999px;
          font-size: 10.5px;
          font-weight: 800;
          box-shadow: 0 4px 12px rgba(249, 115, 22, 0.34);
        }

        .lux-eco-pill {
          background: rgba(15, 23, 42, 0.82);
          backdrop-filter: blur(8px);
          color: #e0e7ff;
          padding: 5px 10px;
          border-radius: 999px;
          font-size: 10.5px;
          font-weight: 700;
        }

        .lux-wish-btn {
          position: absolute;
          top: 12px;
          right: 12px;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: none;
          background: rgba(255, 255, 255, 0.94);
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);
          display: grid;
          place-items: center;
          font-size: 16px;
          cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease;
        }

        .lux-wish-btn:hover {
          transform: scale(1.1);
        }

        .lux-wish-btn.liked {
          background: #fff1f2;
        }

        .lux-card-body {
          padding: 18px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .lux-card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 8px;
        }

        .lux-card-cat {
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--indigo);
          background: var(--lavender-bg);
          padding: 4px 9px;
          border-radius: 999px;
        }

        .lux-card-rating {
          font-size: 12px;
          font-weight: 700;
          color: #b45309;
        }

        .lux-card-title {
          font-family: var(--font-display);
          font-size: 17px;
          font-weight: 700;
          color: var(--navy);
          text-decoration: none;
          line-height: 1.3;
          margin-bottom: 6px;
          display: block;
        }

        .lux-card-title:hover {
          color: var(--electric-blue);
        }

        .lux-card-desc {
          font-size: 13px;
          color: var(--text-subtle);
          line-height: 1.5;
          margin-bottom: 14px;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .lux-card-price-row {
          display: flex;
          align-items: baseline;
          gap: 8px;
          margin-top: auto;
          margin-bottom: 14px;
        }

        .lux-price-now {
          font-family: var(--font-display);
          font-size: 21px;
          font-weight: 800;
          color: var(--navy);
        }

        .lux-price-old {
          font-size: 13px;
          color: #94a3b8;
          text-decoration: line-through;
        }

        .lux-stock-hint {
          margin-left: auto;
          font-size: 11px;
          font-weight: 700;
          color: var(--success);
        }

        .lux-card-actions {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 8px;
        }

        .lux-card-actions .btn {
          padding: 10px 14px;
          font-size: 13px;
        }
      `}</style>

      <article className="lux-product-card">
        <div style={{ position: "relative" }}>
          <Link to={`/products/${id}`} className="lux-card-media">
            <img src={imageSrc} alt={name} loading="lazy" />
          </Link>

          <div className="lux-card-badges">
            <span className="lux-discount-pill">-{discountPercent}% OFF</span>
            {ecoFriendly && <span className="lux-eco-pill">Eco Certified</span>}
          </div>

          <button
            type="button"
            className={`lux-wish-btn ${liked ? "liked" : ""}`}
            onClick={() => toggleWishlist(product)}
            aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          >
            {liked ? "❤️" : "🤍"}
          </button>
        </div>

        <div className="lux-card-body">
          <div className="lux-card-meta">
            <span className="lux-card-cat">{category}</span>
            <span className="lux-card-rating">
              ★ {rating} ({reviewCount})
            </span>
          </div>

          <Link to={`/products/${id}`} className="lux-card-title">
            {name}
          </Link>
          {brand && (
            <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-subtle)", marginBottom: 4 }}>
              by {brand}
            </div>
          )}

          <p className="lux-card-desc">{description}</p>

          <div className="lux-card-price-row">
            <span className="lux-price-now">
              ₹{Number(price || 0).toLocaleString("en-IN")}
            </span>
            <span className="lux-price-old">
              ₹{compareAtPrice.toLocaleString("en-IN")}
            </span>
            {stock !== undefined && (
              <span className="lux-stock-hint">{stock} in stock</span>
            )}
          </div>

          <div className="lux-card-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handlePrimaryAction}
            >
              + Add to Cart
            </button>
            <Link to={`/products/${id}`} className="btn btn-outline">
              View
            </Link>
          </div>
        </div>
      </article>
    </>
  );
}
