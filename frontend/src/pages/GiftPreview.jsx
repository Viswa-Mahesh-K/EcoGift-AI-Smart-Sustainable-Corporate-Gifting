import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ThreeGiftBox from "../components/ThreeGiftBox";
import giftCustomizationService from "../services/giftCustomizationService";
import { resolveProductImage } from "../utils/productVisuals";

export default function GiftPreview() {
  const { shareToken } = useParams();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revealedEarly, setRevealedEarly] = useState(false);
  const [animationStep, setAnimationStep] = useState(1);

  useEffect(() => {
    let active = true;
    giftCustomizationService
      .getPublicPreview(shareToken)
      .then((res) => {
        if (!active) return;
        setPreview(res.preview || res.data || res);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || "Gift preview link is unavailable or expired.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareToken]);

  if (loading) {
    return (
      <main className="page-shell">
        <div className="surface-card" style={{ padding: 48, textAlign: "center" }}>
          <p>Preparing your 3D Gift Unboxing Preview...</p>
        </div>
      </main>
    );
  }

  if (error || !preview) {
    return (
      <main className="page-shell">
        <div className="surface-card" style={{ padding: 48, textAlign: "center", maxWidth: 560, margin: "40px auto" }}>
          <h1 style={{ fontSize: 26, marginBottom: 10 }}>Gift Preview Unavailable</h1>
          <p style={{ color: "var(--text-subtle)", marginBottom: 20 }}>{error || "Could not locate this gift presentation."}</p>
          <Link to="/" className="btn btn-primary">Explore EcoGifts</Link>
        </div>
      </main>
    );
  }

  const locked = Boolean(preview.productsHiddenBySurprise) && !revealedEarly;
  const surpriseOn = Boolean(preview.surpriseReveal?.enabled);

  return (
    <main className="page-shell">
      <div className="surface-card" style={{ padding: 28, marginBottom: 20, background: "linear-gradient(135deg, #1e1b4b, #312e81)", color: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          <div>
            <span className="pill-badge" style={{ background: "rgba(255,255,255,0.16)", color: "#fde68a", marginBottom: 8 }}>
              Digital 3D Gift Presentation · {preview.occasion || "Special Occasion"}
            </span>
            <h1 style={{ fontSize: 30, marginBottom: 6 }}>
              {preview.recipientName ? `A Gift For ${preview.recipientName}` : "A Personalized Gift For You"}
            </h1>
            <p style={{ color: "#e0e7ff", margin: 0 }}>
              {preview.senderName ? `Sent with care by ${preview.senderName}` : "Crafted on EcoGifts"} · Box Style: {preview.wrapStyle} ({preview.boxSize})
            </p>
          </div>
          {surpriseOn && preview.surpriseReveal?.revealDate && (
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 12, color: "#c7d2fe" }}>Scheduled Surprise Reveal</div>
              <strong style={{ fontSize: 15, color: "#fde68a" }}>
                {new Date(preview.surpriseReveal.revealDate).toLocaleDateString()}
              </strong>
            </div>
          )}
        </div>
      </div>

      {locked && (
        <div className="surface-card" style={{ padding: 20, marginBottom: 20, background: "#fffbeb", border: "1px solid #fde68a", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <strong style={{ color: "#92400e", display: "block" }}>Surprise Reveal Lock Active</strong>
            <span style={{ fontSize: 13.5, color: "#78350f" }}>
              {preview.surpriseReveal?.teaserMessage || "Your surprise items stay tucked away until the scheduled celebration date!"}
            </span>
          </div>
          <span className="pill-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
            🔒 Items Masked Until Reveal Date
          </span>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.25fr 1fr", gap: 22, alignItems: "start" }}>
        <div className="surface-card" style={{ padding: 20 }}>
          <ThreeGiftBox
            isOpen={animationStep >= 3}
            animationStep={animationStep}
            onStepChange={setAnimationStep}
            boxColor={preview.boxColor}
            ribbonColor={preview.ribbonColor}
            wrapStyle={preview.wrapStyle}
            boxSize={preview.boxSize}
            items={preview.productSnapshots || []}
            recipientName={preview.recipientName}
            senderName={preview.senderName}
            greetingTitle={preview.greetingTitle}
            greetingMessage={preview.greetingMessage}
            occasion={preview.occasion}
            cardStyle={preview.cardStyle}
            fontStyle={preview.fontStyle}
            decorations={preview.decorations || []}
            hideProductsForSurprise={locked}
            height={440}
          />
        </div>

        <div className="surface-card" style={{ padding: 24, display: "grid", gap: 16 }}>
          <div>
            <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
              Greeting Card ({preview.cardStyle})
            </span>
            <div style={{ padding: 18, borderRadius: 14, background: "#fffdf7", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>To: {preview.recipientName || "Dear Friend"}</div>
              <h2 style={{ fontSize: 20, margin: "6px 0" }}>{preview.greetingTitle || "A Special Gift"}</h2>
              <p style={{ fontSize: 14.5, lineHeight: 1.55, color: "var(--text)" }}>
                “{preview.greetingMessage || "Wishing you happiness and memorable moments!"}”
              </p>
              <div style={{ fontSize: 13, fontWeight: 700, textAlign: "right", color: "var(--indigo)" }}>
                — {preview.senderName || "Someone who cares"}
              </div>
            </div>
          </div>

          {!locked && (preview.productSnapshots || []).length > 0 && (
            <div>
              <strong style={{ fontSize: 14, display: "block", marginBottom: 8 }}>
                Gifts Inside ({preview.productSnapshots.length})
              </strong>
              <div style={{ display: "grid", gap: 8 }}>
                {preview.productSnapshots.map((item, idx) => (
                  <div key={idx} style={{ display: "flex", gap: 10, alignItems: "center", padding: 10, borderRadius: 10, background: "var(--cream)" }}>
                    <img
                      src={resolveProductImage(item)}
                      alt={item.productName}
                      style={{ width: 46, height: 46, borderRadius: 8, objectFit: "cover" }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{item.productName}</div>
                      <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>
                        {item.category} · Qty {item.quantity}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {preview.surpriseReveal?.enabled && !preview.productsHiddenBySurprise && !revealedEarly && (
            <button type="button" className="btn btn-accent" onClick={() => setRevealedEarly(true)}>
              Reveal Surprise Now ✨
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
