import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import productService from "../services/productService";

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") || "ALL";
  const initialQuery = searchParams.get("q") || "";
  const initialEco = searchParams.get("eco") === "true";

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState(initialQuery);
  const [priceRange, setPriceRange] = useState("ALL");
  const [ecoOnly, setEcoOnly] = useState(initialEco);
  const [sortBy, setSortBy] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setTimeout(() => setSearch(initialQuery), 0);
  }, [initialQuery]);

  const setSelectedCategory = (cat) => {
    const next = {};
    if (cat && cat !== "ALL") next.category = cat;
    if (search.trim()) next.q = search.trim();
    setSearchParams(next);
  };

  useEffect(() => {
    productService
      .getAllProducts({ limit: 500 })
      .then((response) => {
        const data = response.data;
        setProducts(Array.isArray(data) ? data : data?.products || response.products || []);
      })
      .catch(() => {
        setError("Unable to load collections. Please verify your backend server.");
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return ["ALL", ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((product) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        `${product.name} ${product.category || ""} ${product.description || ""}`
          .toLowerCase()
          .includes(q);

      const matchesCategory =
        selectedCategory === "ALL" ||
        String(product.category || "").toLowerCase().includes(selectedCategory.toLowerCase()) ||
        selectedCategory.toLowerCase().includes(String(product.category || "").toLowerCase());

      const price = Number(product.price) || 0;
      const matchesPrice =
        priceRange === "ALL" ||
        (priceRange === "UNDER_500" && price <= 500) ||
        (priceRange === "500_1000" && price >= 500 && price <= 1000) ||
        (priceRange === "OVER_1000" && price > 1000);

      const matchesEco = !ecoOnly || Boolean(product.ecoFriendly);

      return matchesSearch && matchesCategory && matchesPrice && matchesEco;
    });

    const sorted = [...list];
    if (sortBy === "price_asc") sorted.sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") sorted.sort((a, b) => b.price - a.price);
    if (sortBy === "sustainability") {
      sorted.sort((a, b) => (b.sustainabilityScore || 0) - (a.sustainabilityScore || 0));
    }
    return sorted;
  }, [products, search, selectedCategory, priceRange, ecoOnly, sortBy]);

  return (
    <main className="page-shell">
      <style>{`
        .gg-catalog-banner {
          background: #F7EFE5;
          border: 1px solid #EADBC8;
          border-radius: 22px;
          padding: 36px 40px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
          margin-bottom: 24px;
        }

        .gg-catalog-banner h1 {
          font-size: clamp(28px, 3.4vw, 40px);
          color: #064B35;
          margin-bottom: 8px;
        }

        .gg-catalog-banner p {
          color: #525252;
          font-size: 14.5px;
          max-width: 580px;
          margin: 0;
        }

        .gg-catalog-controls {
          background: #FFFFFF;
          border: 1px solid #EADBC8;
          border-radius: 18px;
          padding: 20px;
          box-shadow: var(--shadow-sm);
          margin-bottom: 26px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .gg-catalog-top {
          display: grid;
          grid-template-columns: 1.6fr 1fr 1fr auto;
          gap: 12px;
          align-items: center;
        }

        .gg-catalog-input,
        .gg-catalog-select {
          width: 100%;
          padding: 11px 14px;
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #FFF8F1;
          font-size: 13.5px;
          color: #252525;
          outline: none;
        }

        .gg-catalog-input:focus,
        .gg-catalog-select:focus {
          border-color: #064B35;
        }

        .gg-eco-toggle {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #F7EFE5;
          font-size: 13px;
          font-weight: 600;
          color: #064B35;
          cursor: pointer;
          white-space: nowrap;
        }

        .gg-cat-chips {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .gg-cat-chip {
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid #EADBC8;
          background: #FFF8F1;
          color: #525252;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }

        .gg-cat-chip:hover {
          border-color: #C99A45;
          color: #064B35;
        }

        .gg-cat-chip.active {
          background: #064B35;
          border-color: #064B35;
          color: #FFF8F1;
        }

        .gg-catalog-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .gg-catalog-empty {
          background: #FFFFFF;
          border: 1px dashed #EADBC8;
          border-radius: 20px;
          padding: 56px 24px;
          text-align: center;
        }

        @media (max-width: 1120px) {
          .gg-catalog-grid {
            grid-template-columns: repeat(3, 1fr);
          }
          .gg-catalog-top {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 780px) {
          .gg-catalog-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 540px) {
          .gg-catalog-grid,
          .gg-catalog-top {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <section className="gg-catalog-banner">
        <div>
          <span className="pill-badge" style={{ marginBottom: 10 }}>
            GoldenGifts Curated House
          </span>
          <h1>Collections &amp; Fine Gifts</h1>
          <p>
            Explore thoughtful gifts starting from ₹100 through executive keepsakes — complete with
            transparent bulk savings and custom luxury wrapping.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <strong style={{ fontSize: 32, fontFamily: "var(--font-display)", color: "#064B35" }}>
            {filteredProducts.length}
          </strong>
          <div style={{ fontSize: 12.5, color: "#6e6a63" }}>Selections Available</div>
        </div>
      </section>

      <section id="categories" className="gg-catalog-controls">
        <div className="gg-catalog-top">
          <input
            className="gg-catalog-input"
            placeholder="Search watches, floral hampers, teen gifts, deskware..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="gg-catalog-select"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
          >
            <option value="ALL">All Price Ranges</option>
            <option value="UNDER_500">₹100 – ₹500</option>
            <option value="500_1000">₹500 – ₹1,000</option>
            <option value="OVER_1000">Above ₹1,000</option>
          </select>

          <select
            className="gg-catalog-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="sustainability">Highest Craft Score</option>
          </select>

          <label className="gg-eco-toggle">
            <input
              type="checkbox"
              checked={ecoOnly}
              onChange={(e) => setEcoOnly(e.target.checked)}
            />
            Artisan Eco Only
          </label>
        </div>

        <div className="gg-cat-chips">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`gg-cat-chip ${selectedCategory === cat ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === "ALL" ? "All Collections" : cat}
            </button>
          ))}
        </div>
      </section>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <div className="gg-catalog-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="skeleton" style={{ height: 350 }} />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="gg-catalog-empty">
          <h3 style={{ fontSize: 22, color: "#064B35", marginBottom: 8 }}>No matching gifts found</h3>
          <p style={{ color: "#6e6a63", marginBottom: 18 }}>
            Clear your search keyword or switch collection filters to explore more items.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setSearch("");
              setSelectedCategory("ALL");
              setPriceRange("ALL");
              setEcoOnly(false);
            }}
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="gg-catalog-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
