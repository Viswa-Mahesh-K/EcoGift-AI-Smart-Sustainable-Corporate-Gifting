import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import hamperService from "../services/hamperService";
import productService from "../services/productService";
import { resolveProductImage } from "../utils/productVisuals";

export default function CreateHamper() {
  const navigate = useNavigate();
  const { addToCart, showToast } = useStore();

  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState({});
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    productService
      .getAllProducts({ limit: 500 })
      .then((res) => {
        const data = res.data;
        setProducts(Array.isArray(data) ? data : data?.products || res.products || []);
      })
      .catch(() => setError("Unable to load products."))
      .finally(() => setLoading(false));
  }, []);

  const updateQuantity = (id, quantity) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (quantity <= 0) delete next[id];
      else next[id] = quantity;
      return next;
    });
  };

  const selectedItems = products
    .filter((product) => (selected[product.id] || 0) > 0)
    .map((product) => ({
      ...product,
      quantity: selected[product.id]
    }));

  const total = selectedItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * item.quantity,
    0
  );

  const handleAddHamperToCart = () => {
    if (!selectedItems.length) {
      setError("Select at least one product for your hamper.");
      return;
    }
    selectedItems.forEach((item) => {
      addToCart({ ...item, image: resolveProductImage(item) }, item.quantity);
    });
    navigate("/cart");
  };

  const createHamper = async () => {
    if (!authService.isLoggedIn()) {
      showToast("Please sign in to save custom hampers", "info");
      navigate("/login");
      return;
    }
    if (!name.trim()) {
      setError("Enter a name for your custom gift hamper.");
      return;
    }
    if (!selectedItems.length) {
      setError("Select at least one product to include in your hamper.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      const response = await hamperService.createHamper({
        name: name.trim(),
        items: selectedItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity
        }))
      });
      const hamperId = response.data?.id || response.hamper?.id;
      showToast(`Custom hamper "${name.trim()}" saved!`, "success");
      navigate(hamperId ? `/my-hamper?id=${hamperId}` : "/my-hamper");
    } catch (err) {
      setError(err.response?.data?.message || "Could not create hamper.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page-shell">
      <style>{`
        .studio-banner {
          background: linear-gradient(135deg, #1e1b4b 0%, #4f46e5 55%, #f97316 125%);
          color: #ffffff;
          border-radius: 26px;
          padding: 32px 36px;
          display: grid;
          grid-template-columns: 1.3fr 0.75fr;
          gap: 24px;
          align-items: center;
          margin-bottom: 28px;
          box-shadow: var(--shadow-lg);
        }

        .studio-banner img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 18px;
          border: 1px solid rgba(255, 255, 255, 0.28);
          box-shadow: var(--shadow-md);
        }

        .studio-layout {
          display: grid;
          grid-template-columns: 1.45fr 1fr;
          gap: 26px;
          align-items: start;
        }

        .studio-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 18px;
        }

        .studio-card {
          background: #ffffff;
          border: 1.5px solid var(--border);
          border-radius: 20px;
          overflow: hidden;
          box-shadow: var(--shadow-sm);
          transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
        }

        .studio-card.selected {
          border-color: var(--orange);
          box-shadow: 0 12px 28px rgba(249, 115, 22, 0.16);
        }

        .studio-card:hover {
          transform: translateY(-4px);
        }

        .studio-card-img {
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: var(--lavender-bg);
          position: relative;
        }

        .studio-card-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.4s ease;
        }

        .studio-card:hover .studio-card-img img {
          transform: scale(1.06);
        }

        .studio-qty-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 12px;
        }

        .studio-stepper {
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
        }

        .studio-stepper button {
          width: 32px;
          height: 32px;
          border: none;
          background: var(--lavender-bg);
          font-weight: 800;
          cursor: pointer;
        }

        .studio-stepper span {
          min-width: 34px;
          text-align: center;
          font-size: 13px;
          font-weight: 700;
        }

        .studio-preview {
          background: linear-gradient(160deg, #ffffff 0%, #f5f3ff 100%);
          border: 1.5px solid rgba(79, 70, 229, 0.2);
          border-radius: 24px;
          padding: 26px;
          box-shadow: var(--shadow-md);
          position: sticky;
          top: 96px;
        }

        .preview-box-visual {
          border-radius: 16px;
          overflow: hidden;
          aspect-ratio: 16 / 9;
          margin-bottom: 18px;
          position: relative;
        }

        .preview-box-visual img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .preview-input {
          width: 100%;
          padding: 13px 14px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: #ffffff;
          font-size: 14px;
          margin: 8px 0 16px;
        }

        .preview-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 0;
          border-bottom: 1px solid var(--border);
        }

        .preview-item img {
          width: 46px;
          height: 46px;
          border-radius: 10px;
          object-fit: cover;
        }

        @media (max-width: 980px) {
          .studio-banner,
          .studio-layout {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 580px) {
          .studio-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <section className="studio-banner">
        <div>
          <span
            className="pill-badge"
            style={{ background: "rgba(255,255,255,0.18)", color: "#ffffff", marginBottom: 12 }}
          >
            🎁 Custom Gift Hamper Studio
          </span>
          <h1 style={{ fontSize: "clamp(28px, 3.4vw, 40px)", marginBottom: 10 }}>
            Design Your Signature Corporate Gift Box
          </h1>
          <p style={{ color: "#e0e7ff", lineHeight: 1.65, maxWidth: 540 }}>
            Combine sustainable electronics, drinkware, gourmet tea, and artisan packaging into
            a custom hamper—preview live composition, save it, and generate bulk quotations.
          </p>
        </div>
        <img src="/images/hero-hamper.jpg" alt="Custom gift box composition" />
      </section>

      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="studio-layout">
        <div>
          {loading ? (
            <div className="studio-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton" style={{ height: 300 }} />
              ))}
            </div>
          ) : (
            <div className="studio-grid">
              {products.map((product) => {
                const qty = selected[product.id] || 0;
                return (
                  <article
                    className={`studio-card ${qty > 0 ? "selected" : ""}`}
                    key={product.id}
                  >
                    <div className="studio-card-img">
                      <img src={resolveProductImage(product)} alt={product.name} loading="lazy" />
                      {qty > 0 && (
                        <span
                          className="pill-badge"
                          style={{
                            position: "absolute",
                            top: 10,
                            right: 10,
                            background: "var(--orange)",
                            color: "#fff"
                          }}
                        >
                          {qty} in Box
                        </span>
                      )}
                    </div>
                    <div style={{ padding: 16 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: "var(--indigo)" }}>
                        {product.category}
                      </span>
                      <h3 style={{ fontSize: 16, margin: "4px 0 6px" }}>{product.name}</h3>
                      <div className="studio-qty-bar">
                        <strong style={{ fontSize: 18, color: "var(--navy)" }}>
                          ₹{Number(product.price).toLocaleString("en-IN")}
                        </strong>
                        <div className="studio-stepper">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, qty - 1)}
                          >
                            −
                          </button>
                          <span>{qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, qty + 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="studio-preview">
          <div className="preview-box-visual">
            <img src="/images/hero-hamper.jpg" alt="Gift box preview" />
          </div>

          <h2 style={{ fontSize: 22, marginBottom: 4 }}>Live Hamper Composition</h2>
          <p style={{ fontSize: 13, color: "var(--text-subtle)", marginBottom: 14 }}>
            Name your gift box and preview included items
          </p>

          <label style={{ fontSize: 12.5, fontWeight: 700 }}>Hamper Name</label>
          <input
            className="preview-input"
            placeholder="e.g. Executive Diwali Eco Kit"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          {selectedItems.length === 0 ? (
            <div
              style={{
                padding: "20px 14px",
                textAlign: "center",
                borderRadius: 12,
                background: "#ffffff",
                border: "1px dashed var(--border)",
                color: "var(--text-subtle)",
                fontSize: 13,
                marginBottom: 18
              }}
            >
              Select items on the left to build your gift box.
            </div>
          ) : (
            <div style={{ marginBottom: 18 }}>
              {selectedItems.map((item) => (
                <div className="preview-item" key={item.id}>
                  <img src={resolveProductImage(item)} alt={item.name} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>
                      {item.quantity} × ₹{item.price}
                    </div>
                  </div>
                  <strong>₹{(item.price * item.quantity).toLocaleString("en-IN")}</strong>
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 20,
              fontWeight: 800,
              fontFamily: "var(--font-display)",
              marginBottom: 18
            }}
          >
            <span>Per-Hamper Total</span>
            <span>₹{total.toLocaleString("en-IN")}</span>
          </div>

          <button
            type="button"
            className="btn btn-accent"
            style={{ width: "100%", marginBottom: 10 }}
            onClick={createHamper}
            disabled={saving}
          >
            {saving ? "Saving Hamper..." : "Save Custom Hamper →"}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: "100%" }}
            onClick={handleAddHamperToCart}
          >
            + Add Selected Items to Cart
          </button>
        </aside>
      </div>
    </main>
  );
}
