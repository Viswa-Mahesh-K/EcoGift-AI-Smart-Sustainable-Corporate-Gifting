import { useEffect, useState } from "react";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/storeContextValue";
import aiEcosystemService from "../services/aiEcosystemService";

const MOODS = [
  { name: "Happiness", emoji: "☀️", color: "#f59e0b" },
  { name: "Romance", emoji: "💐", color: "#ec4899" },
  { name: "Celebration", emoji: "🎉", color: "#f97316" },
  { name: "Relaxation", emoji: "🍵", color: "#10b981" },
  { name: "Luxury", emoji: "💎", color: "#4f46e5" },
  { name: "Surprise", emoji: "🎁", color: "#8b5cf6" },
  { name: "Friendship", emoji: "🤝", color: "#0ea5e9" },
  { name: "Motivation", emoji: "🚀", color: "#2563eb" }
];

export default function MoodShopping() {
  const { showToast } = useStore();
  const [selected, setSelected] = useState(["Happiness", "Celebration"]);
  const [budget, setBudget] = useState("");
  const [collections, setCollections] = useState([]);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);

  const runMoodSearch = async (moodsList = selected, maxBudget = budget) => {
    setLoading(true);
    try {
      const res = await aiEcosystemService.shopByMoods({
        moods: moodsList,
        budget: maxBudget || null
      });
      setCollections(res.collections || []);
      setSource(res.source || "");
    } catch {
      showToast("Unable to load mood collections.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    aiEcosystemService
      .shopByMoods({ moods: ["Happiness", "Celebration"] })
      .then((res) => {
        if (!active) return;
        setCollections(res.collections || []);
        setSource(res.source || "");
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleMood = (name) => {
    setSelected((prev) =>
      prev.includes(name)
        ? prev.length > 1
          ? prev.filter((m) => m !== name)
          : prev
        : [...prev, name]
    );
  };

  return (
    <main className="page-shell">
      <section
        style={{
          background: "linear-gradient(135deg, #0B3829 0%, #064B35 100%)",
          color: "#FFF8F1",
          border: "1px solid rgba(201,154,69,0.4)",
          borderRadius: 24,
          padding: "34px 38px",
          marginBottom: 24
        }}
      >
        <span className="pill-badge" style={{ background: "rgba(255,248,241,0.12)", borderColor: "rgba(201,154,69,0.5)", color: "#C99A45", marginBottom: 10 }}>
          AI Mood-Based Shopping
        </span>
        <h1 style={{ fontSize: 34, color: "#FFF8F1", marginBottom: 8 }}>Shop by Mood &amp; Emotion</h1>
        <p style={{ color: "rgba(247,239,229,0.82)", maxWidth: 660 }}>
          Select one or more moods to curate personalized eco-friendly collections matched from real
          catalog products.
        </p>
      </section>

      <div className="surface-card" style={{ padding: 22, marginBottom: 28 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          {MOODS.map((m) => {
            const active = selected.includes(m.name);
            return (
              <button
                key={m.name}
                type="button"
                onClick={() => toggleMood(m.name)}
                style={{
                  padding: "10px 18px",
                  borderRadius: 999,
                  border: active ? `2px solid ${m.color}` : "1px solid var(--border)",
                  background: active ? m.color : "#ffffff",
                  color: active ? "#ffffff" : "var(--navy)",
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                {m.emoji} {m.name}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="number"
            min="0"
            placeholder="Optional max price (₹)"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid var(--border)", width: 220 }}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => runMoodSearch(selected, budget)}
          >
            Curate Selected Moods →
          </button>
          {source && (
            <span style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
              Powered by {source}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 240 }} />
      ) : (
        <div style={{ display: "grid", gap: 32 }}>
          {collections.map((col) => (
            <section key={col.mood}>
              <div style={{ marginBottom: 14 }}>
                <h2 style={{ fontSize: 24 }}>{col.title}</h2>
                <p style={{ color: "var(--text-subtle)", fontSize: 14 }}>{col.explanation}</p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20 }}>
                {(col.products || []).map((product) => (
                  <ProductCard key={`${col.mood}-${product.id}`} product={product} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
