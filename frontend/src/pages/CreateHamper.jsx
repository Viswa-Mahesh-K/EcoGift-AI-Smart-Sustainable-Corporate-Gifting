import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ThreeGiftBox from "../components/ThreeGiftBox";
import { useStore } from "../context/storeContextValue";
import aiEcosystemService from "../services/aiEcosystemService";
import authService from "../services/authService";
import hamperService from "../services/hamperService";
import productService from "../services/productService";
import quotationService from "../services/quotationService";
import recommendationService from "../services/recommendationService";
import { resolveProductImage } from "../utils/productVisuals";

const STUDIO_LEGACY_WRAP_MAP = {
  ECO_KRAFT: "Classic",
  ROYAL_NAVY: "Premium",
  VELVET_PURPLE: "Luxury",
  GOLD_CELEBRATION: "Celebration"
};

const STUDIO_VALID_WRAPS = ["Classic", "Luxury", "Minimal", "Floral", "Celebration", "Premium"];
const FREE_STUDIO_WRAPS = new Set(["Classic", "Minimal", "ECO_KRAFT"]);

const normalizeStudioWrap = (raw = "Classic") => {
  if (STUDIO_VALID_WRAPS.includes(raw)) return raw;
  return STUDIO_LEGACY_WRAP_MAP[String(raw || "").toUpperCase()] || "Classic";
};

export default function CreateHamper() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryEditId = searchParams.get("edit") || searchParams.get("hamperId") || "";
  const queryAddProductId = searchParams.get("addProduct") || "";
  const { addToCart, showToast } = useStore();

  const [products, setProducts] = useState([]);
  const [savedHampers, setSavedHampers] = useState([]);
  const [activeHamperId, setActiveHamperId] = useState(queryEditId);
  const [selected, setSelected] = useState({});
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState("Corporate Appreciation");
  const [recipientName, setRecipientName] = useState("");
  const [senderName, setSenderName] = useState("");
  const [greetingTitle, setGreetingTitle] = useState("A Special Gift For You");
  const [aiBudget, setAiBudget] = useState("4000");
  const [wrapStyle, setWrapStyle] = useState("Classic");
  const [boxColor, setBoxColor] = useState("#102038");
  const [ribbonColor, setRibbonColor] = useState("#C8A45D");
  const [boxSize, setBoxSize] = useState("MEDIUM");
  const [cardStyle, setCardStyle] = useState("ELEGANT");
  const [fontStyle, setFontStyle] = useState("SERIF");
  const [decorations, setDecorations] = useState([]);
  const [greetingCardMessage, setGreetingCardMessage] = useState("");
  const [boxOpen3D, setBoxOpen3D] = useState(true);
  const [emotionResult, setEmotionResult] = useState(null);
  const [compatResult, setCompatResult] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const applyHamperToStudio = useCallback((h) => {
    if (!h) return;
    setActiveHamperId(h.id || "");
    setName(h.hamperName || h.name || "");
    setWrapStyle(normalizeStudioWrap(h.wrapStyle));
    setBoxColor(h.boxColor || "#102038");
    setRibbonColor(h.ribbonColor || "#C8A45D");
    setBoxSize(h.boxSize || "MEDIUM");
    setGreetingTitle(h.greetingTitle || "A Special Gift For You");
    setGreetingCardMessage(h.greetingCardMessage || "");
    setOccasion(h.occasion || "Corporate Appreciation");
    setRecipientName(h.recipientName || "");
    setSenderName(h.senderName || "");
    setCardStyle(h.cardStyle || "ELEGANT");
    setFontStyle(h.fontStyle || "SERIF");
    setDecorations(Array.isArray(h.decorations) ? h.decorations : []);
    const map = {};
    (h.items || []).forEach((it) => {
      const pid = String(it.productId?.id || it.productId?._id || it.productId || "");
      if (pid) map[pid] = it.quantity || 1;
    });
    setSelected(map);
  }, []);

  const resetStudioToBlank = () => {
    setActiveHamperId("");
    setName("");
    setWrapStyle("Classic");
    setBoxColor("#102038");
    setRibbonColor("#C8A45D");
    setBoxSize("MEDIUM");
    setGreetingTitle("A Special Gift For You");
    setGreetingCardMessage("");
    setOccasion("Corporate Appreciation");
    setRecipientName("");
    setSenderName("");
    setCardStyle("ELEGANT");
    setFontStyle("SERIF");
    setDecorations([]);
    setSelected({});
    setEmotionResult(null);
    setCompatResult(null);
  };

  useEffect(() => {
    productService
      .getAllProducts({ limit: 500 })
      .then((res) => {
        const data = res.data;
        const list = Array.isArray(data) ? data : data?.products || res.products || [];
        setProducts(list);
        if (queryAddProductId) {
          const target = list.find((p) => p.id === queryAddProductId);
          if (target && (target.availableStock ?? target.stock ?? 0) > 0) {
            setSelected((prev) => ({ ...prev, [target.id]: (prev[target.id] || 0) + 1 }));
          }
        }
      })
      .catch(() => setError("Unable to load products."))
      .finally(() => setLoading(false));
  }, [queryAddProductId]);

  useEffect(() => {
    if (!authService.isLoggedIn()) return;
    let active = true;
    hamperService
      .getAllHampers()
      .then((res) => {
        if (!active) return;
        const list = res.hampers || res.data?.hampers || res.content || [];
        setSavedHampers(list);
        const match = (queryEditId && list.find((h) => h.id === queryEditId)) || list[0];
        if (match) {
          applyHamperToStudio(match);
        }
      })
      .catch(() => {});

    if (queryEditId) {
      hamperService
        .getHamperById(queryEditId)
        .then((res) => {
          if (!active) return;
          const h = res.hamper || res.data;
          if (h) applyHamperToStudio(h);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [queryEditId, applyHamperToStudio]);

  const updateQuantity = (id, quantity) => {
    const prod = products.find((p) => p.id === id);
    const maxStock = Number(prod?.availableStock ?? prod?.stock ?? 9999);
    if (quantity > maxStock) {
      showToast(`Only ${maxStock} unit(s) available in stock for "${prod?.name || "item"}".`, "error");
      return;
    }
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

  const itemsSubtotal = selectedItems.reduce(
    (sum, item) => sum + (Number(item.effectivePrice ?? item.price) || 0) * item.quantity,
    0
  );
  const wrapCharge = !FREE_STUDIO_WRAPS.has(wrapStyle) || greetingCardMessage.trim() ? 149 : 0;
  const shippingCharge = itemsSubtotal === 0 ? 0 : itemsSubtotal >= 2500 ? 0 : 149;
  const total = Number((itemsSubtotal + wrapCharge + shippingCharge).toFixed(2));

  const handleAiBuildHamper = async () => {
    setAiBusy(true);
    setError("");
    try {
      const res = await recommendationService.getSuggestedHampers({
        budgetPerHamper: Number(aiBudget) || 4000,
        occasion,
        query: `${occasion} ${recipientName}`.trim(),
        recipientCount: 1
      });
      const first = (res.suggestedHampers || [])[0];
      if (!first?.items?.length) {
        showToast("AI couldn't assemble a combo within that budget—try raising it.", "info");
        return;
      }
      const nextMap = {};
      first.items.forEach((it) => {
        nextMap[String(it.productId)] = it.quantity || 1;
      });
      setSelected(nextMap);
      if (!name.trim()) setName(first.hamperName || `${occasion} AI Hamper`);
      showToast(`AI curated "${first.hamperName}"!`, "success");
    } catch {
      showToast("AI hamper generation failed.", "error");
    } finally {
      setAiBusy(false);
    }
  };

  const handleCheckCompatibility = async () => {
    if (selectedItems.length < 2) {
      showToast("Select at least 2 items to check compatibility.", "warning");
      return;
    }
    try {
      const res = await aiEcosystemService.checkCompatibility(selectedItems.map((i) => i.id));
      setCompatResult(res);
    } catch (err) {
      showToast(err.response?.data?.message || "Compatibility check failed.", "error");
    }
  };

  const handleEmotionScore = async () => {
    if (!selectedItems.length) {
      showToast("Select at least 1 product to compute Gift Emotion Score.", "warning");
      return;
    }
    try {
      const res = await aiEcosystemService.getEmotionScore({
        productIds: selectedItems.map((i) => i.id),
        occasion,
        personalizationText: greetingCardMessage,
        recipientInterests: recipientName,
        budgetPerHamper: Number(aiBudget) || null
      });
      setEmotionResult(res);
    } catch (err) {
      showToast(err.response?.data?.message || "Could not calculate emotion score.", "error");
    }
  };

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
      const payload = {
        name: name.trim(),
        occasion,
        recipientName,
        senderName,
        greetingTitle,
        wrapStyle,
        boxColor,
        ribbonColor,
        boxSize,
        cardStyle,
        fontStyle,
        decorations,
        greetingCardMessage,
        emotionScore: emotionResult?.score ?? null,
        items: selectedItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity
        }))
      };
      const response = activeHamperId
        ? await hamperService.updateHamper(activeHamperId, payload)
        : await hamperService.createHamper(payload);
      const hamperId = response.data?.id || response.hamper?.id || activeHamperId;
      showToast(
        activeHamperId ? `Updated hamper "${name.trim()}"!` : `Custom hamper "${name.trim()}" saved!`,
        "success"
      );
      navigate(hamperId ? `/my-hamper?id=${hamperId}` : "/my-hamper");
    } catch (err) {
      setError(err.response?.data?.message || "Could not create hamper.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndQuote = async () => {
    if (!authService.isLoggedIn()) {
      showToast("Please sign in to request a hamper quotation", "info");
      navigate("/login");
      return;
    }
    if (!selectedItems.length) {
      setError("Select at least one product to request a quotation.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const payload = {
        name: name.trim() || `${occasion || "Corporate"} Custom Hamper`,
        occasion,
        recipientName,
        senderName,
        greetingTitle,
        wrapStyle,
        boxColor,
        ribbonColor,
        boxSize,
        cardStyle,
        fontStyle,
        decorations,
        greetingCardMessage,
        emotionScore: emotionResult?.score ?? null,
        items: selectedItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity
        }))
      };
      const response = activeHamperId
        ? await hamperService.updateHamper(activeHamperId, payload)
        : await hamperService.createHamper(payload);
      const hamperId = response.data?.id || response.hamper?.id || activeHamperId;
      await quotationService.generateQuotation({
        hamperId,
        hamperCount: 1,
        customizationCharge: wrapCharge,
        deliveryCharge: shippingCharge
      });
      showToast("Hamper saved & formal quotation generated!", "success");
      navigate("/quotations");
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate quotation for hamper.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page-shell">
      <style>{`
        .studio-banner {
          background: linear-gradient(135deg, #102038 0%, #182B49 100%);
          color: #FAF7F2;
          border: 1px solid rgba(200, 164, 93, 0.42);
          border-radius: 24px;
          padding: 32px 36px;
          display: grid;
          grid-template-columns: 1.3fr 0.75fr;
          gap: 24px;
          align-items: center;
          margin-bottom: 28px;
          box-shadow: var(--shadow-md);
        }

        .studio-banner img {
          width: 100%;
          aspect-ratio: 16 / 10;
          object-fit: cover;
          border-radius: 16px;
          border: 1px solid rgba(201, 154, 69, 0.45);
          box-shadow: var(--shadow-md);
        }

        .studio-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
          gap: 26px;
          align-items: start;
        }

        .studio-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 18px;
        }

        .studio-card {
          background: #FFFFFF;
          color: #252525;
          border: 1px solid #EADBC8;
          border-radius: 18px;
          overflow: hidden;
          box-shadow: var(--shadow-sm);
          transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
        }

        .studio-card.selected {
          border-color: #C99A45;
          box-shadow: 0 12px 26px rgba(11, 56, 41, 0.12);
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
          background: linear-gradient(160deg, #ffffff 0%, #FAF7F2 100%);
          border: 1.5px solid rgba(200, 164, 93, 0.45);
          border-radius: 24px;
          padding: 26px;
          box-shadow: var(--shadow-md);
          position: sticky;
          top: 96px;
          max-height: calc(100vh - 116px);
          overflow-y: auto;
          overscroll-behavior: contain;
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
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid #EADBC8;
          background: #FFFFFF;
          color: #252525;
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

          .studio-preview {
            position: static;
            max-height: none;
            overflow-y: visible;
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

      <section className="surface-card" style={{ padding: 18, marginBottom: 22, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, display: "block" }}>Occasion</label>
          <input value={occasion} onChange={(e) => setOccasion(e.target.value)} style={{ padding: 9, borderRadius: 10, border: "1px solid var(--border)" }} />
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, display: "block" }}>Recipient / Theme</label>
          <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="e.g., Executive / Client" style={{ padding: 9, borderRadius: 10, border: "1px solid var(--border)" }} />
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, display: "block" }}>Budget per Hamper (₹)</label>
          <input type="number" min="100" value={aiBudget} onChange={(e) => setAiBudget(e.target.value)} style={{ padding: 9, borderRadius: 10, border: "1px solid var(--border)", width: 140 }} />
        </div>
        <button type="button" className="btn btn-primary btn-sm" disabled={aiBusy} onClick={handleAiBuildHamper}>
          {aiBusy ? "Curating..." : "✦ AI Auto-Build Hamper"}
        </button>
      </section>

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
                      <h3 style={{ fontSize: 16, margin: "4px 0 4px" }}>{product.name}</h3>
                      <div style={{ fontSize: 12, color: (product.availableStock ?? product.stock ?? 0) > 0 ? "#165B3F" : "#9B2C2C", fontWeight: 600 }}>
                        {(product.availableStock ?? product.stock ?? 0) > 0
                          ? `${product.availableStock ?? product.stock} units in stock`
                          : "Out of stock"}
                      </div>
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
          {savedHampers.length > 0 && (
            <div style={{ marginBottom: 14, padding: 12, borderRadius: 14, background: "#FAF7F2", border: "1px solid #E5DDD0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#102038" }}>
                  Saved Hamper / 3D Unbox Design
                </label>
                <button type="button" className="btn btn-outline btn-sm" style={{ padding: "3px 10px", fontSize: 11.5 }} onClick={resetStudioToBlank}>
                  + New Blank
                </button>
              </div>
              <select
                value={activeHamperId}
                onChange={(e) => {
                  const found = savedHampers.find((h) => h.id === e.target.value);
                  if (found) applyHamperToStudio(found);
                  else resetStudioToBlank();
                }}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 10, border: "1px solid var(--border)", fontSize: 13 }}
              >
                <option value="">Create a new blank hamper...</option>
                {savedHampers.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.hamperName} · {normalizeStudioWrap(h.wrapStyle)} ({h.items?.length || 0} items)
                  </option>
                ))}
              </select>
            </div>
          )}

          <ThreeGiftBox
            isOpen={boxOpen3D}
            boxColor={boxColor}
            ribbonColor={ribbonColor}
            wrapStyle={normalizeStudioWrap(wrapStyle)}
            boxSize={boxSize}
            items={selectedItems}
            recipientName={recipientName}
            senderName={senderName}
            greetingTitle={greetingTitle}
            occasion={occasion}
            cardStyle={cardStyle}
            fontStyle={fontStyle}
            decorations={decorations}
            greetingMessage={greetingCardMessage}
            height={250}
          />
          <div style={{ display: "flex", justifyContent: "center", gap: 8, margin: "10px 0 14px", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setBoxOpen3D((v) => !v)}>
              {boxOpen3D ? "Close 3D Lid" : "Open 3D Lid ✨"}
            </button>
            <Link
              to={activeHamperId ? `/3d-unboxing?hamperId=${activeHamperId}` : "/3d-unboxing"}
              className="btn btn-outline btn-sm"
            >
              Full 3D Unbox Studio →
            </Link>
          </div>

          <h2 style={{ fontSize: 22, marginBottom: 4 }}>Live Hamper Composition</h2>
          <p style={{ fontSize: 13, color: "var(--text-subtle)", marginBottom: 14 }}>
            Name your gift box, customize wrap & greeting card, and verify compatibility
          </p>

          <label style={{ fontSize: 12.5, fontWeight: 700 }}>Hamper Name</label>
          <input
            className="preview-input"
            placeholder="e.g. Executive Diwali Eco Kit"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Gift Wrapping</label>
              <select value={wrapStyle} onChange={(e) => setWrapStyle(e.target.value)} className="preview-input" style={{ marginBottom: 0 }}>
                <option value="Classic">Classic Kraft (Free)</option>
                <option value="Minimal">Minimal Ivory (Free)</option>
                <option value="Luxury">Luxury Velvet (+₹149)</option>
                <option value="Floral">Floral Garden (+₹149)</option>
                <option value="Celebration">Celebration Gold (+₹149)</option>
                <option value="Premium">Midnight Premium (+₹149)</option>
              </select>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, display: "block" }}>Box</label>
                <input type="color" value={boxColor} onChange={(e) => setBoxColor(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700, display: "block" }}>Ribbon</label>
                <input type="color" value={ribbonColor} onChange={(e) => setRibbonColor(e.target.value)} />
              </div>
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 700 }}>Recipient / Company Name (Card)</label>
          <input
            className="preview-input"
            placeholder="e.g. Priya Sharma / Acme Corp"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />

          <label style={{ fontSize: 12, fontWeight: 700 }}>Personalized Greeting Card</label>
          <input
            className="preview-input"
            placeholder="Message printed on card..."
            value={greetingCardMessage}
            onChange={(e) => setGreetingCardMessage(e.target.value)}
          />

          {selectedItems.length === 0 ? (
            <div
              style={{
                padding: "20px 14px",
                textAlign: "center",
                borderRadius: 12,
                background: "#F7EFE5",
                border: "1px dashed #EADBC8",
                color: "#6e6a63",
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

          <div style={{ fontSize: 13, color: "var(--text-subtle)", display: "grid", gap: 4, marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Products Subtotal</span>
              <span>₹{itemsSubtotal.toLocaleString("en-IN")}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Wrap & Greeting Card</span>
              <span>₹{wrapCharge}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Shipping (Free above ₹2,500)</span>
              <span>₹{shippingCharge}</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 20,
              fontWeight: 800,
              fontFamily: "var(--font-display)",
              marginBottom: 14
            }}
          >
            <span>Per-Hamper Total</span>
            <span>₹{total.toLocaleString("en-IN")}</span>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button type="button" className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={handleEmotionScore}>
              ✨ Emotion Score
            </button>
            <button type="button" className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={handleCheckCompatibility}>
              🔍 Check Compatibility
            </button>
          </div>

          {emotionResult && (
            <div style={{ padding: 12, borderRadius: 12, background: "#fef3c7", fontSize: 12.5, marginBottom: 12 }}>
              <strong>Gift Emotion Score: {emotionResult.score}/100 ({emotionResult.grade})</strong>
              <div style={{ marginTop: 4 }}>{emotionResult.improvementTips?.[0]}</div>
              <div style={{ marginTop: 4, opacity: 0.78, fontSize: 11 }}>{emotionResult.disclaimer}</div>
            </div>
          )}

          {compatResult && (
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: compatResult.overallCompatible ? "#dcfce7" : "#fee2e2",
                fontSize: 12.5,
                marginBottom: 12
              }}
            >
              <strong>{compatResult.overallCompatible ? "✓ Items Compatible" : "⚠ Pairing Alert"}</strong>
              <div style={{ marginTop: 4 }}>{compatResult.summary}</div>
            </div>
          )}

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
            className="btn btn-gold"
            style={{ width: "100%", marginBottom: 10 }}
            onClick={handleSaveAndQuote}
            disabled={saving}
          >
            Request Quotation for Hamper
          </button>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: "100%", marginBottom: 10 }}
            onClick={handleAddHamperToCart}
          >
            + Add Selected Items to Cart
          </button>

          <button
            type="button"
            className="btn btn-outline"
            style={{ width: "100%" }}
            onClick={() => {
              if (!selectedItems.length) {
                setError("Select at least one product for your hamper.");
                return;
              }
              selectedItems.forEach((item) => {
                addToCart({ ...item, image: resolveProductImage(item) }, item.quantity);
              });
              navigate("/checkout");
            }}
          >
            Proceed to 3D Checkout →
          </button>
        </aside>
      </div>
    </main>
  );
}
