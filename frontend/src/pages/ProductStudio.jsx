import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ThreeProductStudio from "../components/ThreeProductStudio";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import customizationService from "../services/customizationService";
import productService from "../services/productService";

const STUDIO_COLORS = ["#2563eb", "#1e1b4b", "#f97316", "#059669", "#db2777", "#334155"];

export default function ProductStudio() {
  const { productId: paramId } = useParams();
  const navigate = useNavigate();
  const { addToCart, showToast } = useStore();

  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState(paramId || "");
  const [colorHex, setColorHex] = useState("#2563eb");
  const [customName, setCustomName] = useState("");
  const [customText, setCustomText] = useState("");
  const [artworkFile, setArtworkFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [savedDesigns, setSavedDesigns] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    productService
      .getAllProducts({ limit: 80 })
      .then((res) => {
        if (!active) return;
        const list = res.products || res.content || res.data?.products || [];
        setProducts(list);
        if (!paramId && list[0]) setSelectedProductId(list[0].id);
      })
      .catch(() => {});

    if (authService.isLoggedIn()) {
      customizationService
        .getMyCustomizations()
        .then((res) => {
          if (active) setSavedDesigns(res.customizations || []);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [paramId]);

  const activeProduct = products.find((p) => p.id === selectedProductId) || products[0] || null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      showToast("Only JPG, PNG, WEBP, or GIF artwork is allowed.", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image size must be 5 MB or less.", "error");
      return;
    }
    setArtworkFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSaveAndAdd = async (addImmediately = false) => {
    if (!authService.isLoggedIn()) {
      showToast("Please sign in to save custom designs.", "info");
      navigate("/login");
      return;
    }
    if (!activeProduct) return;

    setSaving(true);
    try {
      let payload;
      if (artworkFile) {
        const fd = new FormData();
        fd.append("productId", activeProduct.id);
        fd.append("colorHex", colorHex);
        fd.append("customName", customName);
        fd.append("customText", customText);
        fd.append("image", artworkFile);
        payload = fd;
      } else {
        payload = {
          productId: activeProduct.id,
          colorHex,
          customName,
          customText
        };
      }

      const res = await customizationService.saveCustomization(payload);
      const saved = res.customization || res.data;
      setSavedDesigns((prev) => [saved, ...prev]);
      showToast("3D Product Customization saved!", "success");

      if (addImmediately) {
        addToCart(
          {
            ...activeProduct,
            price: saved.totalUnitPrice,
            customizationId: saved.id,
            customizationSummary: `${saved.colorHex}${saved.customName ? ` · ${saved.customName}` : ""}`,
            customImageUrl: saved.uploadedImageUrl || ""
          },
          1
        );
        navigate("/cart");
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save customization.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          3D Product Customization Studio
        </span>
        <h1 style={{ fontSize: 32 }}>Personalize Eco Gifts in 3D</h1>
        <p style={{ color: "var(--text-subtle)" }}>
          Customize finish colors, engrave recipient names, upload company logos/artwork, preview in 3D, and add straight to your cart.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 24, alignItems: "start" }}>
        <div className="surface-card" style={{ padding: 20 }}>
          <ThreeProductStudio
            colorHex={colorHex}
            customName={customName}
            customText={customText}
            productTitle={activeProduct?.name || "EcoGift"}
            previewImageUrl={previewUrl}
            height={390}
          />
        </div>

        <div className="surface-card" style={{ padding: 24, display: "grid", gap: 15 }}>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Select Base Product</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (₹{p.effectivePrice ?? p.price})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Color Finish</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
              {STUDIO_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColorHex(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: c,
                    border: colorHex === c ? "3px solid var(--navy)" : "1px solid #cbd5e1",
                    cursor: "pointer"
                  }}
                />
              ))}
              <input type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Recipient Name / Engraving</label>
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              maxLength={60}
              placeholder="e.g., Ananya Rao"
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Custom Message / Tagline</label>
            <input
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              maxLength={140}
              placeholder="e.g., Happy 5th Work Anniversary!"
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Upload Logo / Custom Image (JPG/PNG/WEBP, max 5MB)</label>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileChange} style={{ display: "block", marginTop: 6 }} />
          </div>

          {activeProduct && (
            <div style={{ padding: 12, borderRadius: 12, background: "var(--cream)", fontSize: 13.5 }}>
              Base ₹{Number(activeProduct.effectivePrice ?? activeProduct.price).toLocaleString("en-IN")} + Customization{" "}
              {artworkFile ? "₹199 (artwork + engraving)" : "₹99 (text/color)"} ={" "}
              <strong>
                ₹{(Number(activeProduct.effectivePrice ?? activeProduct.price) + (artworkFile ? 199 : 99)).toLocaleString("en-IN")}
              </strong>
            </div>
          )}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-outline" disabled={saving} onClick={() => handleSaveAndAdd(false)}>
              Save Design
            </button>
            <button type="button" className="btn btn-accent" disabled={saving} onClick={() => handleSaveAndAdd(true)}>
              {saving ? "Saving..." : "Save & Add to Cart →"}
            </button>
          </div>
        </div>
      </div>

      {savedDesigns.length > 0 && (
        <section style={{ marginTop: 32 }}>
          <h2 style={{ fontSize: 22, marginBottom: 14 }}>My Saved Custom Designs</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
            {savedDesigns.map((d) => (
              <div key={d.id} className="surface-card" style={{ padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{d.productName}</strong>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", background: d.colorHex }} />
                </div>
                <div style={{ fontSize: 13, color: "var(--text-subtle)", margin: "6px 0" }}>
                  Name: {d.customName || "—"} · Note: {d.customText || "—"}
                </div>
                <strong>₹{Number(d.totalUnitPrice).toLocaleString("en-IN")}</strong>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
