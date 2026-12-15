import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ThreeGiftBox from "../components/ThreeGiftBox";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import hamperService from "../services/hamperService";

const WRAP_STYLES = [
  { id: "Classic", label: "Classic Kraft", boxColor: "#8b5a2b" },
  { id: "Luxury", label: "Luxury Velvet", boxColor: "#581c87" },
  { id: "Minimal", label: "Minimal Ivory", boxColor: "#f8fafc" },
  { id: "Floral", label: "Floral Garden", boxColor: "#be185d" },
  { id: "Celebration", label: "Celebration Gold", boxColor: "#b45309" },
  { id: "Premium", label: "Midnight Premium", boxColor: "#0f172a" }
];

const LEGACY_WRAP_MAP = {
  ECO_KRAFT: "Classic",
  ROYAL_NAVY: "Premium",
  VELVET_PURPLE: "Luxury",
  GOLD_CELEBRATION: "Celebration"
};

const normalizeWrap = (raw) => {
  if (WRAP_STYLES.some((w) => w.id === raw)) return raw;
  return LEGACY_WRAP_MAP[String(raw || "").toUpperCase()] || "Luxury";
};

const BOX_SIZES = ["SMALL", "MEDIUM", "LARGE"];
const DECORATION_OPTIONS = ["Flowers", "Hearts", "Stars", "Confetti", "Leaves", "Occasion"];
const CARD_STYLES = ["ELEGANT", "BOTANICAL", "MODERN", "FESTIVE", "MINIMAL"];
const FONT_STYLES = ["SERIF", "SCRIPT", "MODERN"];
const RIBBON_COLORS = ["#C8A45D", "#E6D5B8", "#102038", "#9f1239", "#ffffff", "#252525", "#b45309", "#1e3a8a"];

export default function VirtualUnboxing() {
  const [searchParams] = useSearchParams();
  const queryHamperId = searchParams.get("hamperId") || "";
  const { cart, showToast } = useStore();
  const [hampers, setHampers] = useState([]);
  const [selectedHamperId, setSelectedHamperId] = useState("");
  const [animationStep, setAnimationStep] = useState(1);
  const [wrapStyle, setWrapStyle] = useState("Luxury");
  const [boxColor, setBoxColor] = useState("#102038");
  const [ribbonColor, setRibbonColor] = useState("#C8A45D");
  const [boxSize, setBoxSize] = useState("MEDIUM");
  const [recipientName, setRecipientName] = useState("Valued Recipient");
  const [senderName, setSenderName] = useState("Corporate Impressions");
  const [greetingTitle, setGreetingTitle] = useState("A Thoughtful Luxury Gift");
  const [occasion, setOccasion] = useState("Celebration");
  const [cardStyle, setCardStyle] = useState("ELEGANT");
  const [fontStyle, setFontStyle] = useState("SERIF");
  const [decorations, setDecorations] = useState(["Stars", "Leaves"]);
  const [greetingCardMessage, setGreetingCardMessage] = useState("Wishing you joy, elegance, and cherished moments!");
  const [saving, setSaving] = useState(false);

  const applyHamperDesign = useCallback((h) => {
    if (!h) return;
    setSelectedHamperId(h.id);
    setWrapStyle(normalizeWrap(h.wrapStyle));
    setBoxColor(h.boxColor || "#102038");
    setRibbonColor(h.ribbonColor || "#C8A45D");
    setBoxSize(h.boxSize || "MEDIUM");
    setRecipientName(h.recipientName || "Valued Recipient");
    setSenderName(h.senderName || "GoldenGifts Atelier");
    setGreetingTitle(h.greetingTitle || "A Thoughtful Luxury Gift");
    setOccasion(h.occasion || "Celebration");
    setCardStyle(h.cardStyle || "ELEGANT");
    setFontStyle(h.fontStyle || "SERIF");
    setDecorations(Array.isArray(h.decorations) && h.decorations.length ? h.decorations : ["Stars", "Leaves"]);
    setGreetingCardMessage(h.greetingCardMessage || "Wishing you joy & sustainable prosperity!");
  }, []);

  useEffect(() => {
    if (!authService.isLoggedIn()) return;
    let active = true;
    hamperService
      .getAllHampers()
      .then((res) => {
        if (!active) return;
        const list = res.data?.hampers || res.hampers || res.content || [];
        setHampers(list);
        const preferred = (queryHamperId && list.find((h) => h.id === queryHamperId)) || list[0];
        if (preferred) {
          applyHamperDesign(preferred);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [queryHamperId, applyHamperDesign]);

  const activeHamper = hampers.find((h) => h.id === selectedHamperId);
  const previewItems = activeHamper?.items?.length ? activeHamper.items : cart;

  const handleWrapPick = (preset) => {
    setWrapStyle(preset.id);
    setBoxColor(preset.boxColor);
  };

  const toggleDecoration = (dec) => {
    setDecorations((prev) => (prev.includes(dec) ? prev.filter((x) => x !== dec) : [...prev, dec]));
  };

  const handleSaveDesign = async () => {
    if (!authService.isLoggedIn()) {
      showToast("Sign in to save your customized 3D gift design.", "info");
      return;
    }

    const designPayload = {
      wrapStyle,
      boxColor,
      ribbonColor,
      boxSize,
      recipientName,
      senderName,
      greetingTitle,
      occasion,
      cardStyle,
      fontStyle,
      decorations,
      greetingCardMessage
    };

    if (!activeHamper) {
      if (!cart.length) {
        showToast("Create a hamper in Hamper Studio or add items to Cart first.", "info");
        return;
      }
      setSaving(true);
      try {
        const created = await hamperService.createHamper({
          name: `${occasion || "Custom"} 3D Gift Hamper`,
          ...designPayload,
          items: cart.map((c) => ({ productId: c.id, quantity: c.quantity || 1 }))
        });
        const newHamper = created.hamper || created.data;
        if (newHamper) {
          setHampers((prev) => [newHamper, ...prev]);
          setSelectedHamperId(newHamper.id);
        }
        showToast("Created hamper & saved your 3D gift design!", "success");
      } catch (err) {
        showToast(err.response?.data?.message || "Failed to save design.", "error");
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    try {
      const updated = await hamperService.updateHamper(activeHamper.id, designPayload);
      const savedDoc = updated.hamper || updated.data;
      if (savedDoc) {
        setHampers((prev) => prev.map((h) => (h.id === savedDoc.id ? savedDoc : h)));
      }
      showToast("3D gift wrap, greeting card & decorations saved to hamper!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save design.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page-shell">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
        <div>
          <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
            Interactive 3D Gift Unboxing
          </span>
          <h1 style={{ fontSize: 32 }}>Virtual 3D Gift Box & Wrap Studio</h1>
          <p style={{ color: "var(--text-subtle)" }}>
            Experience the 6-step interactive unboxing, preview your selected items seated inside the box, customize wrapping, ribbon, decorations & 3D greeting card.
          </p>
        </div>
        {cart.length > 0 && (
          <Link to="/checkout" className="btn btn-accent">
            Personalize Cart & Checkout →
          </Link>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 1fr)", gap: 24, alignItems: "start" }}>
        <div className="surface-card" style={{ padding: 20, minWidth: 0 }}>
          <ThreeGiftBox
            isOpen={animationStep >= 3}
            animationStep={animationStep}
            onStepChange={setAnimationStep}
            boxColor={boxColor}
            ribbonColor={ribbonColor}
            wrapStyle={wrapStyle}
            boxSize={boxSize}
            items={previewItems}
            recipientName={recipientName}
            senderName={senderName}
            greetingTitle={greetingTitle}
            greetingMessage={greetingCardMessage}
            occasion={occasion}
            cardStyle={cardStyle}
            fontStyle={fontStyle}
            decorations={decorations}
            height={440}
          />
        </div>

        <div className="surface-card" style={{ padding: 24, display: "grid", gap: 14 }}>
          {hampers.length > 0 && (
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Select Saved Hamper</label>
              <select
                value={selectedHamperId}
                onChange={(e) => {
                  const found = hampers.find((h) => h.id === e.target.value);
                  if (found) applyHamperDesign(found);
                }}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              >
                {hampers.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.hamperName} ({h.items?.length || 0} items · ₹{h.totalPrice})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Gift Wrapping Style</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 6 }}>
              {WRAP_STYLES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`btn btn-sm ${wrapStyle === preset.id ? "btn-primary" : "btn-outline"}`}
                  onClick={() => handleWrapPick(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700, display: "block" }}>Box Color</label>
              <input type="color" value={boxColor} onChange={(e) => setBoxColor(e.target.value)} style={{ width: 56, height: 36, marginTop: 4 }} />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700, display: "block" }}>Ribbon Color</label>
              <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                {RIBBON_COLORS.map((rc) => (
                  <button
                    key={rc}
                    type="button"
                    aria-label={`Ribbon ${rc}`}
                    onClick={() => setRibbonColor(rc)}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      background: rc,
                      border: ribbonColor === rc ? "3px solid var(--navy)" : "1px solid #cbd5e1",
                      cursor: "pointer"
                    }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700, display: "block" }}>Box Size</label>
              <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                {BOX_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`btn btn-sm ${boxSize === sz ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setBoxSize(sz)}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>To (Recipient)</label>
              <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--border)", marginTop: 4 }} />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>From (Sender)</label>
              <input value={senderName} onChange={(e) => setSenderName(e.target.value)} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--border)", marginTop: 4 }} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Card Style</label>
              <select value={cardStyle} onChange={(e) => setCardStyle(e.target.value)} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--border)", marginTop: 4 }}>
                {CARD_STYLES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Font & Occasion</label>
              <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                <select value={fontStyle} onChange={(e) => setFontStyle(e.target.value)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}>
                  {FONT_STYLES.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <input value={occasion} onChange={(e) => setOccasion(e.target.value)} placeholder="Occasion" style={{ flex: 1, padding: 8, borderRadius: 8, border: "1px solid var(--border)" }} />
              </div>
            </div>
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700 }}>Greeting Title</label>
            <input value={greetingTitle} onChange={(e) => setGreetingTitle(e.target.value)} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--border)", marginTop: 4 }} />
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700 }}>Personalized Greeting Card Message</label>
            <textarea
              rows={2}
              value={greetingCardMessage}
              onChange={(e) => setGreetingCardMessage(e.target.value)}
              placeholder="Write a personal note for your recipient..."
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700 }}>Decorations Around Box</label>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {DECORATION_OPTIONS.map((dec) => (
                <button
                  key={dec}
                  type="button"
                  className={`btn btn-sm ${decorations.includes(dec) ? "btn-primary" : "btn-outline"}`}
                  onClick={() => toggleDecoration(dec)}
                >
                  {dec.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          <div>
            <strong style={{ fontSize: 13 }}>Contents Inside Box ({previewItems.length})</strong>
            <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
              {previewItems.length === 0 ? (
                <span style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
                  Add items in Products or Hamper Studio to inspect inside your 3D box.
                </span>
              ) : (
                previewItems.map((it, idx) => (
                  <div key={idx} style={{ padding: "7px 10px", borderRadius: 8, background: "var(--cream)", fontSize: 13 }}>
                    {it.productName || it.name} × {it.quantity || 1}
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={saving} onClick={handleSaveDesign}>
              {saving ? "Saving Design..." : "Save 3D Gift Design to Hamper"}
            </button>
            {selectedHamperId && (
              <Link to={`/create-hamper?edit=${selectedHamperId}`} className="btn btn-outline">
                Open in Hamper Studio →
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
