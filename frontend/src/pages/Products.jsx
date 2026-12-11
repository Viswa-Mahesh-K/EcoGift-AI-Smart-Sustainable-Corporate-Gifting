import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import productService from "../services/productService";

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") || "ALL";

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [priceRange, setPriceRange] = useState("ALL");
  const [ecoOnly, setEcoOnly] = useState(false);
  const [sortBy, setSortBy] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const setSelectedCategory = (cat) => {
    if (!cat || cat === "ALL") {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
  };

  useEffect(() => {
    productService
      .getAllProducts({ limit: 500 })
      .then((response) => {
        const data = response.data;
        setProducts(Array.isArray(data) ? data : data?.products || response.products || []);
      })
      .catch(() => {
        setError("Unable to load products. Please check your backend connection.");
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
        (priceRange === "UNDER_500" && price < 500) ||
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
        .catalog-banner {
          background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 58%, #2563eb 100%);
          color: #ffffff;
          border-radius: 24px;
          padding: 36px 38px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
          margin-bottom: 26px;
          box-shadow: var(--shadow-md);
        }

        .catalog-banner h1 {
          font-size: clamp(26px, 3.4vw, 38px);
          margin-bottom: 8px;
        }

        .catalog-banner p {
          color: #cbd5e1;
          font-size: 14.5px;
          max-width: 560px;
          margin: 0;
        }

        .catalog-controls {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 20px;
          box-shadow: var(--shadow-sm);
          margin-bottom: 26px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .catalog-top-row {
          display: grid;
          grid-template-columns: 1.6fr 1fr 1fr auto;
          gap: 12px;
          align-items: center;
        }

        .catalog-input,
        .catalog-select {
          width: 100%;
          padding: 12px 14px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: var(--cream);
          font-size: 14px;
          color: var(--navy);
          outline: none;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .catalog-input:focus,
        .catalog-select:focus {
          border-color: var(--electric-blue);
          background: #ffffff;
        }

        .eco-toggle {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 11px 14px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: var(--lavender-bg);
          font-size: 13px;
          font-weight: 700;
          color: var(--deep-purple);
          cursor: pointer;
          white-space: nowrap;
        }

        .cat-chip-row {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          align-items: center;
        }

        .cat-chip {
          padding: 8px 15px;
          border-radius: 999px;
          border: 1px solid var(--border);
          background: #ffffff;
          color: var(--text-muted);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .cat-chip:hover {
          border-color: var(--indigo);
          color: var(--indigo);
        }

        .cat-chip.active {
          background: linear-gradient(135deg, #1e1b4b, #4f46e5);
          color: #ffffff;
          border-color: transparent;
          box-shadow: 0 6px 14px rgba(79, 70, 229, 0.25);
        }

        .catalog-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .catalog-empty {
          text-align: center;
          padding: 60px 20px;
          background: #ffffff;
          border-radius: 20px;
          border: 1px dashed var(--border);
        }

        @media (max-width: 1100px) {
          .catalog-top-row {
            grid-template-columns: 1fr 1fr;
          }
          .catalog-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 600px) {
          .catalog-top-row,
          .catalog-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <section className="catalog-banner">
        <div>
          <span
            className="pill-badge"
            style={{ background: "rgba(249,115,22,0.25)", color: "#fed7aa", marginBottom: 10 }}
          >
            Curated B2B Marketplace
          </span>
          <h1>Explore Sustainable Gifts & Lifestyle</h1>
          <p>
            Browse verified in-stock products with transparent bulk discounts, wishlist
            saving, and instant cart-to-quotation checkout.
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <strong style={{ fontSize: 28, fontFamily: "var(--font-display)" }}>
            {filteredProducts.length}
          </strong>
          <div style={{ fontSize: 12.5, color: "#cbd5e1" }}>Products Matching Filters</div>
        </div>
      </section>

      <section className="catalog-controls">
        <div className="catalog-top-row">
          <input
            className="catalog-input"
            placeholder="Search bamboo tech, drinkware, wellness, materials..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="catalog-select"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
          >
            <option value="ALL">All Price Ranges</option>
            <option value="UNDER_500">Under ₹500</option>
            <option value="500_1000">₹500 – ₹1,000</option>
            <option value="OVER_1000">Above ₹1,000</option>
          </select>

          <select
            className="catalog-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="sustainability">Highest Eco Score</option>
          </select>

          <label className="eco-toggle">
            <input
              type="checkbox"
              checked={ecoOnly}
              onChange={(e) => setEcoOnly(e.target.checked)}
            />
            Eco Certified Only
          </label>
        </div>

        <div className="cat-chip-row">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-chip ${selectedCategory === cat ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === "ALL" ? "All Categories" : cat}
            </button>
          ))}
        </div>
      </section>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <div className="catalog-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="skeleton" style={{ height: 350 }} />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="catalog-empty">
          <h3 style={{ fontSize: 22, marginBottom: 8 }}>No matching products found</h3>
          <p style={{ color: "var(--text-subtle)", marginBottom: 18 }}>
            Try clearing your search keyword or switching category filters.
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
        <div className="catalog-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
