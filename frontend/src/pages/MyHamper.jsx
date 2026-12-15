import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import hamperService from "../services/hamperService";

export default function MyHamper() {
  const navigate = useNavigate();
  const { addToCart, showToast } = useStore();
  const [hampers, setHampers] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [addingId, setAddingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    hamperService
      .getAllHampers()
      .then((res) => {
        const data = res.data;
        setHampers(Array.isArray(data) ? data : data?.hampers || res.hampers || []);
      })
      .catch(() => setError("Unable to load your hampers. Please sign in."))
      .finally(() => setLoading(false));
  }, []);

  const handleAddHamperToCart = (hamper) => {
    setError("");
    setAddingId(hamper.id);
    const hamperCount = Math.max(1, Number(quantities[hamper.id]) || 1);
    const items = hamper.items || [];

    if (items.length === 0) {
      setError("This hamper does not contain any items.");
      setAddingId(null);
      return;
    }

    items.forEach((item) => {
      const unitQty = Math.max(1, Number(item.quantity) || 1) * hamperCount;
      addToCart(
        {
          id: item.productId,
          _id: item.productId,
          name: item.productName || "Curated Gift Item",
          price: Number(item.unitPrice) || 0,
          imageUrl: item.imageUrl
        },
        unitQty
      );
    });

    showToast(`Added ${hamperCount} × "${hamper.name}" to your cart!`, "success");
    setAddingId(null);
    navigate("/cart");
  };

  const handleDelete = async (id) => {
    try {
      await hamperService.deleteHamper(id);
      setHampers((prev) => prev.filter((h) => h.id !== id));
      showToast("Hamper removed", "info");
    } catch {
      setError("Unable to delete hamper.");
    }
  };

  return (
    <main className="page-shell">
      <style>{`
        .mh-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 26px;
        }

        .mh-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }

        .mh-card {
          background: #FFFFFF;
          color: #252525;
          border: 1px solid #EADBC8;
          border-radius: 20px;
          padding: 24px;
          box-shadow: var(--shadow-sm);
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .mh-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: auto;
          padding-top: 12px;
          border-top: 1px solid var(--border);
        }

        .mh-qty-input {
          width: 78px;
          padding: 10px;
          border-radius: 10px;
          border: 1.5px solid var(--border);
          font-weight: 700;
        }

        @media (max-width: 860px) {
          .mh-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="mh-header">
        <div>
          <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
            Saved Gift Boxes
          </span>
          <h1 style={{ fontSize: 32 }}>My Custom Hampers</h1>
        </div>
        <Link to="/create-hamper" className="btn btn-accent">
          + Build New Hamper
        </Link>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <div className="mh-grid">
          {[1, 2].map((n) => (
            <div key={n} className="skeleton" style={{ height: 220 }} />
          ))}
        </div>
      ) : hampers.length === 0 ? (
        <div
          style={{
            background: "#FFFFFF",
            color: "#252525",
            borderRadius: 20,
            padding: 54,
            textAlign: "center",
            border: "1px dashed #EADBC8"
          }}
        >
          <h3 style={{ fontSize: 22, marginBottom: 8 }}>No custom hampers saved yet</h3>
          <p style={{ color: "var(--text-subtle)", marginBottom: 20 }}>
            Combine products in our Hamper Studio to request tailored bulk quotations.
          </p>
          <Link to="/create-hamper" className="btn btn-primary">
            Open Hamper Studio →
          </Link>
        </div>
      ) : (
        <div className="mh-grid">
          {hampers.map((hamper) => (
            <article className="mh-card" key={hamper.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <h2 style={{ fontSize: 20 }}>{hamper.name}</h2>
                <span
                  className="pill-badge"
                  style={{
                    background: "#FAF7F2",
                    color: hamper.status === "QUOTED" ? "#9E7B3B" : "#102038",
                    borderColor: "#E5DDD0"
                  }}
                >
                  {hamper.status || "SAVED"}
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(hamper.items || []).map((item, idx) => (
                  <span
                    key={`${item.productId}-${idx}`}
                    className="pill-badge"
                    style={{ background: "var(--cream-warm)", color: "var(--navy)" }}
                  >
                    {item.quantity}× {item.productName || "Item"} (₹{item.unitPrice})
                  </span>
                ))}
              </div>

              <div style={{ fontSize: 18, fontWeight: 800, color: "var(--navy)" }}>
                Per-Hamper Price: ₹{Number(hamper.totalAmount || 0).toLocaleString("en-IN")}
              </div>

              <div className="mh-actions">
                <label htmlFor={`qty-${hamper.id}`} style={{ fontSize: 13, fontWeight: 700 }}>
                  Qty:
                </label>
                <input
                  id={`qty-${hamper.id}`}
                  className="mh-qty-input"
                  type="number"
                  min="1"
                  value={quantities[hamper.id] ?? 1}
                  onChange={(e) =>
                    setQuantities((prev) => ({ ...prev, [hamper.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleAddHamperToCart(hamper)}
                  disabled={addingId === hamper.id}
                >
                  {addingId === hamper.id ? "Adding..." : "Add Hamper to Cart →"}
                </button>
                <Link to={`/create-hamper?edit=${hamper.id}`} className="btn btn-outline">
                  Edit Design
                </Link>
                <Link to={`/3d-unboxing?hamperId=${hamper.id}`} className="btn btn-outline">
                  3D Unbox
                </Link>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ marginLeft: "auto" }}
                  onClick={() => handleDelete(hamper.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
