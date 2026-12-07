
import React, { useState } from "react";

export default function ProductCard({
  product,
  onAddToHamper = () => {}
}) {
  const [added, setAdded] = useState(false);
  const [liked, setLiked] = useState(false);

  if (!product) return null;

  const {
    id,
    name,
    price,
    image,
    category = "Eco-friendly",
    rating = 4.8,
    description = "A thoughtfully designed sustainable product.",
    ecoFriendly = true
  } = product;

  const handleAdd = () => {
    onAddToHamper(product);
    setAdded(true);

    setTimeout(() => {
      setAdded(false);
    }, 1500);
  };

  return (
    <>
      <style>{`
        .eco-product-card {
          background: #ffffff;
          border: 1px solid #edf0e9;
          border-radius: 17px;
          overflow: hidden;
          transition: all 0.3s ease;
          position: relative;
          font-family: Inter, Arial, sans-serif;
        }

        .eco-product-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 15px 35px rgba(34, 83, 53, 0.11);
          border-color: #d7e6d6;
        }

        .eco-product-image {
          position: relative;
          height: 215px;
          background: #f2f5ef;
          overflow: hidden;
        }

        .eco-product-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .eco-product-card:hover .eco-product-image img {
          transform: scale(1.06);
        }

        .eco-product-badge {
          position: absolute;
          top: 13px;
          left: 13px;
          background: #e4f1e4;
          color: #28643d;
          padding: 7px 11px;
          border-radius: 30px;
          font-size: 10px;
          font-weight: 800;
        }

        .eco-product-like {
          position: absolute;
          top: 12px;
          right: 12px;
          background: white;
          border: none;
          width: 35px;
          height: 35px;
          border-radius: 50%;
          cursor: pointer;
          font-size: 17px;
          box-shadow: 0 3px 10px #00000012;
        }

        .eco-product-content {
          padding: 17px;
        }

        .eco-product-category {
          color: #83a17e;
          text-transform: uppercase;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .eco-product-name {
          color: #244b35;
          font-size: 17px;
          font-weight: 750;
          margin: 9px 0 7px;
        }

        .eco-product-description {
          color: #859087;
          font-size: 12px;
          line-height: 1.6;
          min-height: 38px;
        }

        .eco-product-info {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin: 15px 0;
        }

        .eco-product-price {
          font-size: 21px;
          font-weight: 800;
          color: #205c39;
        }

        .eco-product-rating {
          color: #d89d37;
          font-size: 12px;
          font-weight: 700;
        }

        .eco-product-button {
          width: 100%;
          padding: 12px;
          background: #215d3d;
          color: white;
          border: none;
          border-radius: 9px;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
          transition: 0.25s;
        }

        .eco-product-button:hover {
          background: #16472d;
        }

        .eco-product-button.added {
          background: #e5f2e5;
          color: #205c39;
        }

        @media(max-width: 480px) {
          .eco-product-image {
            height: 170px;
          }

          .eco-product-content {
            padding: 13px;
          }

          .eco-product-name {
            font-size: 15px;
          }
        }
      `}</style>

      <article className="eco-product-card">

        <div className="eco-product-image">

          <img
            src={image || "https://placehold.co/500x400/eaf2e8/245c3a?text=Eco+Product"}
            alt={name}
            loading="lazy"
          />

          {ecoFriendly && (
            <span className="eco-product-badge">
              🌿 ECO FRIENDLY
            </span>
          )}

          <button
            className="eco-product-like"
            onClick={() => setLiked(!liked)}
            aria-label="Add to wishlist"
          >
            {liked ? "❤️" : "♡"}
          </button>

        </div>

        <div className="eco-product-content">

          <span className="eco-product-category">
            {category}
          </span>

          <h3 className="eco-product-name">
            {name}
          </h3>

          <p className="eco-product-description">
            {description}
          </p>

          <div className="eco-product-info">

            <span className="eco-product-price">
              ₹{Number(price).toLocaleString("en-IN")}
            </span>

            <span className="eco-product-rating">
              ★ {rating}
            </span>

          </div>

          <button
            className={`eco-product-button ${added ? "added" : ""}`}
            onClick={handleAdd}
          >
            {added ? "✓ Added to Hamper" : "+ Add to Hamper"}
          </button>

        </div>
      </article>
    </>
  );
}
