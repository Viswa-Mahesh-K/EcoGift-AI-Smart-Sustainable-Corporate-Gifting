import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import hamperService from "../services/hamperService";
import recommendationService from "../services/recommendationService";
import { resolveProductImage } from "../utils/productVisuals";

const CATEGORY_OPTIONS = [
  "",
  "Eco Deskware",
  "Reusable Drinkware",
  "Gift Hampers",
  "Organic Wellness",
  "Beauty & Wellness",
  "Home Products",
  "Accessories",
  "Electronics",
  "Watches"
];

const RECIPIENT_TYPES = [
  "",
  "Employees & New Hires",
  "Corporate Clients",
  "Executive Leadership",
  "VIP Partners",
  "Conference & Event Guests"
];

const SUSTAINABILITY_PREFS = [
  "",
  "Zero Plastic & Biodegradable",
  "Bamboo & Sustainable Wood",
  "Recycled & Upcycled Materials",
  "Organic & Natural Wellness",
  "FSC-Certified Paper & Packaging"
];

const PERSONALIZATION_OPTIONS = [
  "",
  "Corporate Logo Engraving",
  "Custom Silk Ribbon & Branded Box",
  "Personalized Greeting Card",
  "Monogrammed Gift Packaging"
];

export default function Recommendations() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToCart, showToast } = useStore();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [budget, setBudget] = useState(searchParams.get("budget") || "");
  const [recipients, setRecipients] = useState(searchParams.get("recipients") || 10);
  const [occasion, setOccasion] = useState("");
  const [recipientType, setRecipientType] = useState("");
  const [preferredMaterials, setPreferredMaterials] = useState("");
  const [preferredCategory, setPreferredCategory] = useState("");
  const [sustainabilityPreference, setSustainabilityPreference] = useState("");
  const [personalizationRequirements, setPersonalizationRequirements] = useState("");

  const [recommendations, setRecommendations] = useState([]);
  const [suggestedHampers, setSuggestedHampers] = useState([]);
  const [source, setSource] = useState("");
  const [fallbackNote, setFallbackNote] = useState("");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const executeSearch = useCallback(
    async (overrides = {}) => {
      const qVal = (overrides.query ?? query).trim();
      const occVal = (overrides.occasion ?? occasion).trim();
      const recType = (overrides.recipientType ?? recipientType).trim();
      const matVal = (overrides.preferredMaterials ?? preferredMaterials).trim();
      const catVal = (overrides.preferredCategory ?? preferredCategory).trim();
      const susVal = (overrides.sustainabilityPreference ?? sustainabilityPreference).trim();
      const persVal = (overrides.personalizationRequirements ?? personalizationRequirements).trim();
      const budgetVal = overrides.budget ?? budget;
      const qtyVal = overrides.recipients ?? recipients;

      if (!qVal && !occVal && !recType && !matVal && !catVal && !susVal) {
        setError("Please describe your gifting goal or select at least one preference.");
        return;
      }

      setLoading(true);
      setError("");
      setSearched(true);

      try {
        const data = await recommendationService.getRecommendations({
          query: qVal,
          budgetPerHamper: budgetVal ? Number(budgetVal) : undefined,
          recipientCount: Math.max(1, Number(qtyVal) || 1),
          occasion: occVal,
          recipientType: recType,
          preferredMaterials: matVal,
          preferredCategories: catVal ? [catVal] : [],
          sustainabilityPreference: susVal,
          personalizationRequirements: persVal
        });

        const results = Array.isArray(data)
          ? data
          : data?.products || data?.recommendations || data?.results || [];

        setRecommendations(results);
        setSuggestedHampers(data?.suggestedHampers || data?.data?.suggestedHampers || []);
        setSource(data?.source || "FALLBACK");
        setFallbackNote(data?.fallbackNote || data?.data?.fallbackNote || "");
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
    },
    [
      query,
      occasion,
      recipientType,
      preferredMaterials,
      preferredCategory,
      sustainabilityPreference,
      personalizationRequirements,
      budget,
      recipients
    ]
  );

  useEffect(() => {
    const initialQ = searchParams.get("q");
    if (initialQ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      executeSearch({
        query: initialQ,
        budget: searchParams.get("budget") || "",
        recipients: searchParams.get("recipients") || 10
      });
    }
    // run only on initial mount if URL query is provided
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runRecommendations = (event) => {
    event.preventDefault();
    executeSearch();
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
    "Sustainable bamboo welcome kit for new engineers",
    "Festive executive tea & copper candle hamper",
    "Zero-plastic conference giveaway tote & drinkware"
  ];

  return (
    <main className="page-shell">
      <style>{`
        .ai-hero {
          background: linear-gradient(135deg, #102038 0%, #182B49 100%);
          border: 1px solid rgba(200, 164, 93, 0.45);
          color: #FAF7F2;
          border-radius: 22px;
          padding: 36px;
          margin-bottom: 28px;
          box-shadow: var(--shadow-md);
        }

        .ai-form-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-top: 22px;
        }

        .ai-input,
        .ai-select {
          width: 100%;
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid rgba(200, 164, 93, 0.4);
          background: rgba(255, 253, 249, 0.12);
          color: #FAF7F2;
          font-size: 13.5px;
          outline: none;
        }

        .ai-select option {
          color: #1B2330;
          background: #FFFDF9;
        }

        .ai-input::placeholder {
          color: rgba(243, 237, 226, 0.7);
        }

        .ai-prompts {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 14px;
        }

        .ai-prompt-pill {
          background: rgba(255, 253, 249, 0.1);
          border: 1px solid rgba(200, 164, 93, 0.35);
          color: #F3EDE2;
          padding: 6px 12px;
          border-radius: 999px;
          font-size: 12px;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .ai-prompt-pill:hover {
          background: rgba(200, 164, 93, 0.24);
        }

        .ai-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 36px;
        }

        .ai-card {
          background: #FFFFFF;
          color: #1B2330;
          border: 1px solid #E5DDD0;
          border-radius: 18px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-sm);
          transition: transform 0.28s ease, box-shadow 0.28s ease;
        }

        .ai-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-md);
          border-color: #C8A45D;
        }

        .ai-card-img {
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: #F3EDE2;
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
          background: #FAF7F2;
          border-left: 3px solid #C8A45D;
          padding: 10px 12px;
          border-radius: 8px;
          font-size: 13px;
          line-height: 1.55;
          color: #102038;
          margin: 10px 0 14px;
        }

        .ai-eco-box {
          background: #EBF5F0;
          border: 1px solid rgba(22, 91, 63, 0.2);
          padding: 8px 10px;
          border-radius: 8px;
          font-size: 12px;
          color: #165B3F;
          margin-top: 8px;
        }

        .ai-hamper-card {
          background: #FFFDF9;
          border: 1px solid #E5DDD0;
          border-radius: 18px;
          padding: 24px;
          box-shadow: var(--shadow-sm);
          margin-bottom: 18px;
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
          style={{
            background: "rgba(200,164,93,0.18)",
            borderColor: "rgba(200,164,93,0.55)",
            color: "#C8A45D",
            marginBottom: 12
          }}
        >
          ✦ AI Sustainable Gift Intelligence
        </span>
        <h1 style={{ fontSize: "clamp(28px, 3.6vw, 40px)", color: "#FAF7F2", marginBottom: 10 }}>
          AI-Powered Sustainable Product Recommendations
        </h1>
        <p style={{ color: "rgba(243,237,226,0.84)", maxWidth: 720, lineHeight: 1.65 }}>
          Specify your budget, occasion, recipient type, quantity, product category, sustainability
          goal, and personalization needs. Every recommendation uses real database products &amp; live
          inventory.
        </p>

        <form className="ai-form-grid" onSubmit={runRecommendations}>
          <input
            className="ai-input"
            style={{ gridColumn: "span 2" }}
            placeholder="Describe gift preferences (e.g. bamboo deskware, insulated bottles)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <input
            className="ai-input"
            placeholder="Occasion (e.g. Diwali, Onboarding)"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
          />
          <select
            className="ai-select"
            value={recipientType}
            onChange={(e) => setRecipientType(e.target.value)}
          >
            <option value="">Recipient Type (Any)</option>
            {RECIPIENT_TYPES.filter(Boolean).map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>

          <input
            className="ai-input"
            type="number"
            min="1"
            placeholder="Required Quantity (e.g. 25)"
            value={recipients}
            onChange={(e) => setRecipients(e.target.value)}
          />
          <input
            className="ai-input"
            type="number"
            min="1"
            placeholder="Max Budget / unit (₹)"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
          <select
            className="ai-select"
            value={preferredCategory}
            onChange={(e) => setPreferredCategory(e.target.value)}
          >
            <option value="">Product Category (All)</option>
            {CATEGORY_OPTIONS.filter(Boolean).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            className="ai-select"
            value={sustainabilityPreference}
            onChange={(e) => setSustainabilityPreference(e.target.value)}
          >
            <option value="">Sustainability Preference (Any)</option>
            {SUSTAINABILITY_PREFS.filter(Boolean).map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            className="ai-select"
            style={{ gridColumn: "span 2" }}
            value={personalizationRequirements}
            onChange={(e) => setPersonalizationRequirements(e.target.value)}
          >
            <option value="">Personalization Requirement (Optional)</option>
            {PERSONALIZATION_OPTIONS.filter(Boolean).map((po) => (
              <option key={po} value={po}>
                {po}
              </option>
            ))}
          </select>

          <input
            className="ai-input"
            placeholder="Preferred Materials (e.g. Bamboo, Cork)"
            value={preferredMaterials}
            onChange={(e) => setPreferredMaterials(e.target.value)}
          />

          <button type="submit" className="btn btn-gold" disabled={loading}>
            {loading ? "Analyzing Catalog..." : "Get Recommendations ✦"}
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

      {!loading && searched && source && (
        <div
          style={{
            marginBottom: 20,
            padding: "12px 16px",
            borderRadius: 12,
            background: source === "GEMINI" ? "#EBF5F0" : "#FAF7F2",
            border: "1px solid #E5DDD0",
            fontSize: 13,
            color: "#102038"
          }}
        >
          <strong>Recommendation Engine:</strong>{" "}
          {source === "GEMINI"
            ? "Live Gemini AI Curation (verified against MongoDB inventory)"
            : "Deterministic Sustainability Matcher Fallback (verified against MongoDB inventory)"}
          {fallbackNote ? ` — ${fallbackNote}` : ""}
        </div>
      )}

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
            background: "#FFFFFF",
            color: "#1B2330",
            borderRadius: 20,
            padding: 48,
            textAlign: "center",
            border: "1px dashed #E5DDD0"
          }}
        >
          <h3>No matching inventory found for those constraints</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 8 }}>
            Try increasing your per-unit budget or lowering the required quantity.
          </p>
        </div>
      )}

      {!loading && suggestedHampers.length > 0 && (
        <section style={{ marginBottom: 34 }}>
          <h2 style={{ fontSize: 24, marginBottom: 16 }}>
            AI-Suggested Sustainable Gift Hampers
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
                    <span key={item.productId} className="pill-badge">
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
            Recommended Sustainable Corporate Gifts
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
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span className="pill-badge">{prod.category || "Eco Pick"}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#165B3F" }}>
                        🌿 Eco {prod.sustainabilityScore ?? 85}/100
                      </span>
                    </div>
                    <h3 style={{ fontSize: 18, marginBottom: 6 }}>{prodName}</h3>
                    {prod.price != null && (
                      <strong style={{ fontSize: 20, color: "#102038" }}>
                        ₹{Number(prod.price).toLocaleString("en-IN")}
                      </strong>
                    )}
                    <div className="ai-eco-box">
                      <strong>Sustainability:</strong>{" "}
                      {prod.material ? `${prod.material} · ` : ""}
                      {prod.isReusable ? "Reusable · " : ""}
                      {prod.isBiodegradable ? "Biodegradable · " : ""}
                      {prod.certification ? `${prod.certification} · ` : ""}
                      {prod.packagingInfo || "Recyclable FSC kraft packaging"}
                    </div>
                    {reason && <div className="ai-reason-box">{reason}</div>}

                    <div style={{ display: "flex", gap: 8, marginTop: "auto", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() =>
                          addToCart(
                            { ...prod, id: prodId, name: prodName, image: imageSrc },
                            Math.max(1, Number(recipients) || 1)
                          )
                        }
                      >
                        + Cart ({Math.max(1, Number(recipients) || 1)})
                      </button>
                      {prodId && (
                        <>
                          <Link to={`/create-hamper?addProduct=${prodId}`} className="btn btn-gold btn-sm">
                            + Hamper
                          </Link>
                          <Link to={`/products/${prodId}`} className="btn btn-outline btn-sm">
                            Details
                          </Link>
                        </>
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
