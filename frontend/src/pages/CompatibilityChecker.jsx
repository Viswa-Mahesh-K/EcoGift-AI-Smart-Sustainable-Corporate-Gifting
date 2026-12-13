import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import aiEcosystemService from "../services/aiEcosystemService";
import productService from "../services/productService";

export default function CompatibilityChecker() {
  const { addToCart, showToast } = useStore();
  const [catalog, setCatalog] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    productService
      .getAllProducts({ limit: 80 })
      .then((res) => {
        if (!active) return;
        const list = res.products || res.content || res.data?.products || [];
        setCatalog(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 6 ? [...prev, id] : prev
    );
  };

  const handleAnalyze = async () => {
    if (selectedIds.length < 2) {
      showToast("Select at least 2 products to check compatibility.", "warning");
      return;
    }
    setLoading(true);
    try {
      const res = await aiEcosystemService.checkCompatibility(selectedIds);
      setResult(res);
    } catch (err) {
      showToast(err.response?.data?.message || "Compatibility check failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          AI Product Compatibility Checker
        </span>
        <h1 style={{ fontSize: 32 }}>Verify Gift & Product Pairings</h1>
        <p style={{ color: "var(--text-subtle)" }}>
          Select 2 to 6 items to detect dimension mismatches, category conflicts, or get compatible eco alternatives.
        </p>
      </div>

      <div className="surface-card" style={{ padding: 20, marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
          <strong>Selected Products: {selectedIds.length} / 6</strong>
          <button type="button" className="btn btn-primary" disabled={loading || selectedIds.length < 2} onClick={handleAnalyze}>
            {loading ? "Checking Specs..." : "Run Compatibility Analysis →"}
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10, maxHeight: 320, overflowY: "auto" }}>
          {catalog.map((p) => {
            const active = selectedIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggleSelect(p.id)}
                style={{
                  textAlign: "left",
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: active ? "2px solid var(--electric-blue)" : "1px solid var(--border)",
                  background: active ? "#eff6ff" : "#ffffff",
                  cursor: "pointer"
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700 }}>{p.name}</div>
                <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>
                  {p.category} · ₹{Number(p.price).toLocaleString("en-IN")}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {result && (
        <div className="surface-card" style={{ padding: 24, display: "grid", gap: 16 }}>
          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: result.overallCompatible ? "#dcfce7" : "#fef2f2",
              color: result.overallCompatible ? "#166534" : "#991b1b"
            }}
          >
            <strong style={{ fontSize: 18 }}>
              {result.overallCompatible ? "✓ Compatible Selection" : "⚠ Compatibility Warning"} ({result.confidenceStatus})
            </strong>
            <p style={{ marginTop: 6 }}>{result.summary}</p>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {(result.pairs || []).map((pair, idx) => (
              <div
                key={idx}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: "var(--cream)",
                  border: "1px solid var(--border)"
                }}
              >
                <strong>
                  {pair.productA.name} + {pair.productB.name}
                </strong>{" "}
                — <span style={{ fontWeight: 700 }}>{pair.status}</span>
                <div style={{ fontSize: 13, color: "var(--text-subtle)", marginTop: 4 }}>{pair.explanation}</div>
              </div>
            ))}
          </div>

          {result.suggestedAlternatives?.length > 0 && (
            <div>
              <h3 style={{ fontSize: 17, marginBottom: 10 }}>Suggested Compatible Alternatives</h3>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {result.suggestedAlternatives.map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => addToCart(alt, 1)}
                  >
                    + Add {alt.name} (₹{alt.price})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
