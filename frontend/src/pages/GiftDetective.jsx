import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/storeContextValue";
import aiEcosystemService from "../services/aiEcosystemService";
import authService from "../services/authService";
import hamperService from "../services/hamperService";

const OCCASIONS = ["Birthday", "Anniversary", "Wedding Gifts", "Employee Onboarding", "Diwali / Festive", "Client Appreciation", "Receptionist Welcome"];
const AGE_GROUPS = ["Kids & Teens (10-18)", "Young Adults (19-30)", "Professionals (31-45)", "Seniors (46+)"];
const CATEGORIES = ["", "Electronics", "Watches", "Fashion", "Shoes", "Accessories", "Home Products", "Beauty & Wellness", "Gift Hampers", "Eco Deskware", "Reusable Drinkware", "Wedding Gifts", "Receptionist & Front Desk"];

export default function GiftDetective() {
  const navigate = useNavigate();
  const { addToCart, showToast } = useStore();
  const [form, setForm] = useState({
    recipient: "",
    occasion: "Birthday",
    ageGroup: "Professionals (31-45)",
    interests: "",
    personality: "",
    budgetMin: "500",
    budgetMax: "3500",
    preferredCategory: ""
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await aiEcosystemService.runGiftDetective(form);
      setResult(res);
    } catch (err) {
      showToast(err.response?.data?.message || "Gift Detective lookup failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleConvertComboToHamper = async () => {
    const items = result?.giftCombination?.items || [];
    if (!items.length) return;
    if (!authService.isLoggedIn()) {
      items.forEach((entry) => addToCart(entry.product, entry.quantity));
      navigate("/create-hamper");
      return;
    }
    try {
      await hamperService.createHamper({
        name: result.giftCombination.name || "Gift Detective Hamper",
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity }))
      });
      showToast("Converted Gift Detective combination into a saved Hamper!", "success");
      navigate("/my-hamper");
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to save hamper.", "error");
    }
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
          marginBottom: 26
        }}
      >
        <span className="pill-badge" style={{ background: "rgba(255,248,241,0.12)", borderColor: "rgba(201,154,69,0.5)", color: "#C99A45", marginBottom: 10 }}>
          AI Smart Gift Detective
        </span>
        <h1 style={{ fontSize: 34, color: "#FFF8F1", marginBottom: 8 }}>Solve the Perfect Gift Mystery</h1>
        <p style={{ color: "rgba(247,239,229,0.82)", maxWidth: 680 }}>
          Answer 7 quick clues about your recipient and budget—our AI matches real, in-stock
          sustainable gifts with transparent explanations and instant hamper creation.
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        className="surface-card"
        style={{ padding: 26, marginBottom: 28, display: "grid", gap: 16 }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Who is receiving the gift? *</label>
            <input
              value={form.recipient}
              onChange={(e) => setForm((p) => ({ ...p, recipient: e.target.value }))}
              placeholder="e.g., Mother, Best Friend, VIP Client"
              required
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Occasion</label>
            <select
              value={form.occasion}
              onChange={(e) => setForm((p) => ({ ...p, occasion: e.target.value }))}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              {OCCASIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Recipient&apos;s Age Group</label>
            <select
              value={form.ageGroup}
              onChange={(e) => setForm((p) => ({ ...p, ageGroup: e.target.value }))}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              {AGE_GROUPS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Preferred Category</label>
            <select
              value={form.preferredCategory}
              onChange={(e) => setForm((p) => ({ ...p, preferredCategory: e.target.value }))}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              {CATEGORIES.map((c) => (
                <option key={c || "ANY"} value={c}>{c || "Any Category"}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Interests & Hobbies</label>
            <input
              value={form.interests}
              onChange={(e) => setForm((p) => ({ ...p, interests: e.target.value }))}
              placeholder="Coffee, wellness, tech, reading, plants..."
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Personality & Style</label>
            <input
              value={form.personality}
              onChange={(e) => setForm((p) => ({ ...p, personality: e.target.value }))}
              placeholder="Minimalist, luxury, eco-conscious, energetic..."
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Min Budget (₹)</label>
            <input
              type="number"
              min="0"
              value={form.budgetMin}
              onChange={(e) => setForm((p) => ({ ...p, budgetMin: e.target.value }))}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Max Budget (₹)</label>
            <input
              type="number"
              min="0"
              value={form.budgetMax}
              onChange={(e) => setForm((p) => ({ ...p, budgetMax: e.target.value }))}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
        </div>

        <div>
          <button type="submit" className="btn btn-accent" disabled={loading}>
            {loading ? "Analyzing Clues..." : "Run Gift Detective AI →"}
          </button>
        </div>
      </form>

      {result && (
        <div style={{ display: "grid", gap: 24 }}>
          {result.detectiveSummary && (
            <div className="surface-card" style={{ padding: 20, background: "#eef2ff", borderColor: "#c7d2fe" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <strong>Detective Analysis</strong>
                <span className="pill-badge" style={{ background: "#312e81", color: "#fff" }}>
                  Engine: {result.source}
                </span>
              </div>
              <p style={{ fontSize: 14.5 }}>{result.detectiveSummary}</p>
            </div>
          )}

          {result.giftCombination && (
            <div className="surface-card" style={{ padding: 24, border: "1.5px solid #f97316" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
                <div>
                  <span className="pill-badge" style={{ background: "#ffedd5", color: "#9a3412", marginBottom: 6 }}>
                    Recommended Combo
                  </span>
                  <h2 style={{ fontSize: 22 }}>{result.giftCombination.name}</h2>
                  <p style={{ fontSize: 13.5, color: "var(--text-subtle)" }}>{result.giftCombination.reason}</p>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <strong style={{ fontSize: 22 }}>
                    ₹{Number(result.giftCombination.totalPrice).toLocaleString("en-IN")}
                  </strong>
                  <button type="button" className="btn btn-primary" onClick={handleConvertComboToHamper}>
                    Convert to Custom Hamper →
                  </button>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20 }}>
            {(result.recommendations || []).map((rec) => (
              <div key={rec.product.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <ProductCard product={rec.product} />
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 12,
                    background: "var(--cream)",
                    border: "1px solid var(--border)",
                    fontSize: 12.5
                  }}
                >
                  <strong>Why Recommended:</strong> {rec.reason}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
