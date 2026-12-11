import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import hamperService from "../services/hamperService";
import recommendationService from "../services/recommendationService";
import { resolveProductImage } from "../utils/productVisuals";

export default function Recommendations() {
  const navigate = useNavigate();
  const { addToCart, showToast } = useStore();

  const [query, setQuery] = useState("");
  const [budget, setBudget] = useState("");
  const [recipients, setRecipients] = useState(10);
  const [occasion, setOccasion] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [suggestedHampers, setSuggestedHampers] = useState([]);
  const [source, setSource] = useState("");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runRecommendations = async (event) => {
    event.preventDefault();
    const searchQuery = query.trim();

    if (!searchQuery && !occasion.trim()) {
      setError("Describe the occasion or gift preferences you are looking for.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);

    try {
      let data;
      if (budget || occasion || Number(recipients) > 1) {
        data = await recommendationService.getRecommendations({
          query: searchQuery,
          budgetPerHamper: budget ? Number(budget) : undefined,
          recipientCount: Number(recipients) || 1,
          occasion: occasion.trim()
        });
      } else {
        data = await recommendationService.smartSearch(searchQuery);
      }

      const results = Array.isArray(data)
        ? data
        : data?.products || data?.recommendations || data?.results || [];

      if (!Array.isArray(results)) {
        throw new Error("The recommendation service returned an unexpected response.");
      }

      setRecommendations(results);
      setSuggestedHampers(data?.suggestedHampers || data?.data?.suggestedHampers || []);
      setSource(data?.source || "GEMINI");
    } catch (requestError) {
      setRecommendations([]);
      setSuggestedHampers([]);
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load AI recommendations."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAiHamper = async (hamper) => {
    if (!authService.isLoggedIn()) {
      showToast("Sign in to save AI-curated hampers to your account", "info");
      navigate("/login");
      return;
    }

    try {
      await hamperService.createHamper({
        name: hamper.hamperName || "AI Curated Eco Hamper",
        items: (hamper.items || []).map((i) => ({
          productId: i.productId,
          quantity: i.quantity || 1
        }))
      });
      showToast(`Saved "${hamper.hamperName}" to My Hampers!`, "success");
      navigate("/my-hamper");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not save hamper", "error");
    }
  };

  const quickPrompts = [
    "Sustainable welcome kit for new engineers",
    "Festive executive tea & candle hamper",
    "Zero-plastic conference giveaway tote set"
  ];

  return (
    <main className="page-shell">
      <style>{`
        .ai-hero {
          background: radial-gradient(circle at 85% 20%, rgba(56, 189, 248, 0.28), transparent 40%),
                      radial-gradient(circle at 12% 85%, rgba(249, 115, 22, 0.22), transparent 45%),
                      linear-gradient(135deg, #0f172a 0%, #1e1b4b 62%, #312e81 100%);
          color: #ffffff;
          border-radius: 26px;
          padding: 38px 36px;
          margin-bottom: 28px;
          box-shadow: var(--shadow-lg);
        }

        .ai-form-grid {
          display: grid;
          grid-template-columns: 2fr 1fr 0.8fr 1fr auto;
          gap: 12px;
          margin-top: 22px;
        }

        .ai-input {
          width: 100%;
          padding: 13px 15px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          font-size: 14px;
          outline: none;
        }

        .ai-input::placeholder {
          color: #cbd5e1;
        }

        .ai-prompts {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 14px;
        }

        .ai-prompt-pill {
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #e0e7ff;
          padding: 6px 12px;
          border-radius: 999px;
          font-size: 12px;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .ai-prompt-pill:hover {
          background: rgba(56, 189, 248, 0.26);
        }

        .ai-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 36px;
        }

        .ai-card {
          background: #151C2B; color: #F5F3FF;
          border: 1px solid rgba(79, 70, 229, 0.14);
          border-radius: 22px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-sm);
          transition: transform 0.28s ease, box-shadow 0.28s ease;
        }

        .ai-card:hover {
          transform: translateY(-6px);
          box-shadow: var(--shadow-md);
        }

        .ai-card-img {
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: var(--lavender-bg);
        }

        .ai-card-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.45s ease;
        }

        .ai-card:hover .ai-card-img img {
          transform: scale(1.06);
        }

        .ai-reason-box {
          background: linear-gradient(135deg, #f5f3ff, #eff6ff);
          border-left: 3px solid var(--electric-blue);
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 13px;
          line-height: 1.55;
          color: var(--navy);
          margin: 10px 0 16px;
        }

        .ai-hamper-card {
          background: linear-gradient(135deg, #ffffff, #f5f3ff);
          border: 1px solid rgba(79, 70, 229, 0.22);
          border-radius: 22px;
          padding: 24px;
          box-shadow: var(--shadow-md);
          margin-bottom: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
        }

        @media (max-width: 1050px) {
          .ai-form-grid {
            grid-template-columns: 1fr 1fr;
          }
          .ai-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 600px) {
          .ai-form-grid,
          .ai-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <section className="ai-hero">
        <span
          className="pill-badge"
          style={{ background: "rgba(56,189,248,0.22)", color: "#bae6fd", marginBottom: 12 }}
        >
          ✦ Gemini AI Gift Intelligence
        </span>
        <h1 style={{ fontSize: "clamp(28px, 3.6vw, 42px)", marginBottom: 10 }}>
          AI-Powered Sustainable Gift Advisor
        </h1>
        <p style={{ color: "#cbd5e1", maxWidth: 680, lineHeight: 1.65 }}>
          Tell our AI your occasion, per-hamper budget, and team size. Every recommendation is
          validated in real time against live MongoDB inventory and real product pricing.
        </p>

        <form className="ai-form-grid" onSubmit={runRecommendations}>
          <input
            className="ai-input"
            placeholder="Describe what you're looking for (e.g. bamboo tech welcome kit)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <input
            className="ai-input"
            placeholder="Occasion (e.g. Diwali)"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
          />
          <input
            className="ai-input"
            type="number"
            min="1"
            placeholder="Recipients"
            value={recipients}
            onChange={(e) => setRecipients(e.target.value)}
          />
          <input
            className="ai-input"
            type="number"
            min="1"
            placeholder="Max ₹ / hamper"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
          <button type="submit" className="btn btn-accent" disabled={loading}>
            {loading ? "Analyzing..." : "Find Gifts ✨"}
          </button>
        </form>

        <div className="ai-prompts">
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              className="ai-prompt-pill"
              onClick={() => setQuery(p)}
            >
              “{p}”
            </button>
          ))}
        </div>
      </section>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading && (
        <div className="ai-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: 370 }} />
          ))}
        </div>
      )}

      {!loading && searched && !error && recommendations.length === 0 && (
        <div
          style={{
            background: "#151C2B", color: "#F5F3FF",
            borderRadius: 20,
            padding: 48,
            textAlign: "center",
            border: "1px dashed var(--border)"
          }}
        >
          <h3>No matching inventory found for those constraints</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 8 }}>
            Try increasing your per-hamper budget or lowering the recipient quantity.
          </p>
        </div>
      )}

      {!loading && suggestedHampers.length > 0 && (
        <section style={{ marginBottom: 34 }}>
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>
            AI-Suggested Hamper Combinations{" "}
            {source && (
              <span
                className="pill-badge"
                style={{ background: "var(--lavender)", color: "var(--indigo)", marginLeft: 8 }}
              >
                {source}
              </span>
            )}
          </h2>
          {suggestedHampers.map((hamper, idx) => (
            <div className="ai-hamper-card" key={`${hamper.hamperName}-${idx}`}>
              <div style={{ flex: 1, minWidth: 260 }}>
                <h3 style={{ fontSize: 20, marginBottom: 6 }}>{hamper.hamperName}</h3>
                <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 10 }}>
                  {hamper.reason}
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {(hamper.items || []).map((item) => (
                    <span
                      key={item.productId}
                      className="pill-badge"
                      style={{ background: "#fff7ed", color: "#ea580c" }}
                    >
                      {item.quantity}× {item.productName} (₹{item.unitPrice})
                    </span>
                  ))}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>Per Hamper</div>
                <strong style={{ fontSize: 26, fontFamily: "var(--font-display)", display: "block", marginBottom: 10 }}>
                  ₹{Number(hamper.perHamperPrice || 0).toLocaleString("en-IN")}
                </strong>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSaveAiHamper(hamper)}
                >
                  Save to My Hampers
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {!loading && recommendations.length > 0 && (
        <section>
          <h2 style={{ fontSize: 24, marginBottom: 18 }}>
            Personalised Product Matches
          </h2>
          <div className="ai-grid">
            {recommendations.map((rec, index) => {
              const prod = rec.product || rec;
              const prodId = prod.id ?? rec.productId;
              const prodName = prod.name || prod.productName || `Gift #${index + 1}`;
              const imageSrc = resolveProductImage(prod);
              const reason = rec.reason || rec.explanation;

              return (
                <article className="ai-card" key={prodId ?? index}>
                  <div className="ai-card-img">
                    <img src={imageSrc} alt={prodName} loading="lazy" />
                  </div>
                  <div style={{ padding: 20, display: "flex", flexDirection: "column", flex: 1 }}>
                    <span
                      className="pill-badge"
                      style={{
                        alignSelf: "flex-start",
                        background: "var(--lavender-bg)",
                        color: "var(--indigo)",
                        marginBottom: 8
                      }}
                    >
                      {prod.category || "AI Pick"}
                    </span>
                    <h3 style={{ fontSize: 18, marginBottom: 6 }}>{prodName}</h3>
                    {prod.price != null && (
                      <strong style={{ fontSize: 20, color: "var(--navy)" }}>
                        ₹{Number(prod.price).toLocaleString("en-IN")}
                      </strong>
                    )}
                    {reason && <div className="ai-reason-box">{reason}</div>}

                    <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ flex: 1 }}
                        onClick={() => addToCart({ ...prod, id: prodId, name: prodName, image: imageSrc }, 1)}
                      >
                        + Add to Cart
                      </button>
                      {prodId && (
                        <Link to={`/products/${prodId}`} className="btn btn-outline">
                          Details
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
