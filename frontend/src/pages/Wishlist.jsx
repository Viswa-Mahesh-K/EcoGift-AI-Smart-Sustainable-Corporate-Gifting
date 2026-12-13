import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import buyerService from "../services/buyerService";

export default function Wishlist() {
  const { wishlist, toggleWishlist } = useStore();
  const [serverWishlist, setServerWishlist] = useState([]);
  const [loading, setLoading] = useState(authService.isLoggedIn());

  useEffect(() => {
    if (!authService.isLoggedIn()) return;
    let active = true;
    buyerService
      .getWishlist()
      .then((res) => {
        if (!active) return;
        setServerWishlist(res.products || res.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const displayItems = serverWishlist.length > 0 ? serverWishlist : wishlist;

  const handleRemove = async (product) => {
    toggleWishlist(product);
    if (authService.isLoggedIn()) {
      try {
        const res = await buyerService.removeFromWishlist(product.id);
        setServerWishlist(res.products || res.items || []);
      } catch {
        // local state already toggled
      }
    }
  };

  return (
    <main className="page-shell">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
        <div>
          <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
            Saved Favorites
          </span>
          <h1 style={{ fontSize: 32 }}>My Gift Wishlist</h1>
        </div>
        <Link to="/products" className="btn btn-outline">
          Browse Catalog →
        </Link>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 220 }} />
      ) : displayItems.length === 0 ? (
        <div className="surface-card" style={{ padding: 54, textAlign: "center" }}>
          <h3>Your wishlist is empty</h3>
          <p style={{ color: "var(--text-subtle)", margin: "8px 0 20px" }}>
            Save sustainable gifts while browsing so you can quickly include them in hampers or bulk orders.
          </p>
          <Link to="/products" className="btn btn-primary">
            Explore Sustainable Products
          </Link>
        </div>
      ) : (
        <div className="product-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 22 }}>
          {displayItems.map((product) => (
            <div key={product.id} style={{ position: "relative" }}>
              <ProductCard product={product} />
              {serverWishlist.some((s) => s.id === product.id) && (
                <button
                  type="button"
                  onClick={() => handleRemove(product)}
                  className="btn btn-outline btn-sm"
                  style={{ width: "100%", marginTop: 8 }}
                >
                  Remove from Saved Wishlist
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
