import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import sellerService from "../services/sellerService";
import { resolveProductImage } from "../utils/productVisuals";
import SellerLayout from "./SellerLayout";

const CATEGORY_OPTIONS = [
  "Electronics",
  "Watches",
  "Fashion",
  "Shoes",
  "Accessories",
  "Home Products",
  "Beauty & Wellness",
  "Gift Hampers",
  "Eco Deskware",
  "Reusable Drinkware",
  "Organic Wellness",
  "Artisan Packaging",
  "Wedding Gifts",
  "Receptionist & Front Desk"
];

const emptyForm = {
  name: "",
  category: "Eco Deskware",
  brand: "",
  price: "",
  originalPrice: "",
  stock: "",
  material: "",
  sustainabilityScore: 85,
  ecoFriendly: true,
  isReusable: false,
  isBiodegradable: false,
  certification: "",
  packagingInfo: "100% recyclable FSC-certified kraft box with paper cushioning",
  discountPercentage: 0,
  offerLabel: "",
  minNegotiablePrice: "",
  imagesText: "",
  description: "",
  story: "",
  highlightsText: "",
  seoKeywordsText: ""
};

const STATUS_BADGE = {
  PENDING: { bg: "#fef3c7", color: "#92400e" },
  APPROVED: { bg: "#dcfce7", color: "#166534" },
  REJECTED: { bg: "#fee2e2", color: "#991b1b" }
};

export default function SellerProducts() {
  const { showToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const filterStatus = searchParams.get("status") || "";
  const isInventoryView = searchParams.get("view") === "inventory";
  const [products, setProducts] = useState([]);
  const [manualOpen, setManualOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiStoryResult, setAiStoryResult] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const showForm = manualOpen || editingId !== null || searchParams.get("action") === "add";

  const fetchProducts = async (status = filterStatus) => {
    try {
      const res = await sellerService.getProducts(status);
      setProducts(res.products || res.content || []);
    } catch {
      showToast("Unable to load your products.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    sellerService
      .getProducts(filterStatus)
      .then((res) => {
        if (!active) return;
        setProducts(res.products || res.content || []);
      })
      .catch(() => {
        if (active) showToast("Unable to load your products.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterStatus, showToast]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setSelectedFiles([]);
    setEditingId(null);
    setManualOpen(false);
    if (searchParams.get("action")) {
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  };

  const handleEdit = (p) => {
    const imgList = Array.isArray(p.images) && p.images.length ? p.images : p.imageUrl ? [p.imageUrl] : [];
    setForm({
      name: p.name || "",
      category: p.category || "Eco Deskware",
      brand: p.brand || "",
      price: p.price ?? "",
      originalPrice: p.originalPrice ?? "",
      stock: p.availableStock ?? p.stock ?? 0,
      material: p.material || "",
      sustainabilityScore: p.sustainabilityScore ?? 85,
      ecoFriendly: Boolean(p.isEcoFriendly ?? true),
      isReusable: Boolean(p.isReusable),
      isBiodegradable: Boolean(p.isBiodegradable),
      certification: p.certification || "",
      packagingInfo: p.packagingInfo || "100% recyclable FSC-certified kraft box with paper cushioning",
      discountPercentage: p.discountPercentage ?? 0,
      offerLabel: p.offerLabel || "",
      minNegotiablePrice: p.minNegotiablePrice ?? "",
      imagesText: imgList.join("\n"),
      description: p.description || "",
      story: p.story || "",
      highlightsText: Array.isArray(p.highlights) ? p.highlights.join(", ") : "",
      seoKeywordsText: Array.isArray(p.seoKeywords) ? p.seoKeywords.join(", ") : ""
    });
    setSelectedFiles([]);
    setEditingId(p.id);
    setManualOpen(true);
  };

  const handleQuickStockSave = async (product) => {
    const nextStock = Number(
      stockDrafts[product.id] !== undefined
        ? stockDrafts[product.id]
        : (product.availableStock ?? product.stock ?? 0)
    );
    if (!Number.isFinite(nextStock) || nextStock < 0) {
      showToast("Stock must be 0 or greater.", "error");
      return;
    }
    try {
      await sellerService.updateProduct(product.id, { stock: nextStock });
      showToast(`Updated stock for ${product.name} to ${nextStock}.`, "success");
      fetchProducts(filterStatus);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update inventory.", "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const imageUrls = form.imagesText
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      let payload;
      if (selectedFiles.length > 0) {
        const fd = new FormData();
        fd.append("name", form.name);
        fd.append("category", form.category);
        fd.append("brand", form.brand);
        fd.append("price", String(Number(form.price)));
        if (form.originalPrice) fd.append("originalPrice", String(Number(form.originalPrice)));
        fd.append("stock", String(Number(form.stock) || 0));
        fd.append("material", form.material);
        fd.append("sustainabilityScore", String(Number(form.sustainabilityScore) || 85));
        fd.append("ecoFriendly", String(form.ecoFriendly));
        fd.append("isReusable", String(form.isReusable));
        fd.append("isBiodegradable", String(form.isBiodegradable));
        fd.append("certification", form.certification);
        fd.append("packagingInfo", form.packagingInfo);
        fd.append("discountPercentage", String(Number(form.discountPercentage) || 0));
        fd.append("offerLabel", form.offerLabel);
        if (form.minNegotiablePrice !== "") fd.append("minNegotiablePrice", String(Number(form.minNegotiablePrice)));
        fd.append("description", form.description);
        fd.append("story", form.story);
        fd.append("highlights", form.highlightsText);
        fd.append("seoKeywords", form.seoKeywordsText);
        fd.append("images", JSON.stringify(imageUrls));
        if (imageUrls[0]) fd.append("imageUrl", imageUrls[0]);
        selectedFiles.forEach((file) => fd.append("images", file));
        payload = fd;
      } else {
        payload = {
          name: form.name,
          category: form.category,
          brand: form.brand,
          price: Number(form.price),
          ...(form.originalPrice ? { originalPrice: Number(form.originalPrice) } : {}),
          stock: Number(form.stock) || 0,
          material: form.material,
          sustainabilityScore: Number(form.sustainabilityScore) || 85,
          ecoFriendly: form.ecoFriendly,
          isReusable: form.isReusable,
          isBiodegradable: form.isBiodegradable,
          certification: form.certification,
          packagingInfo: form.packagingInfo,
          discountPercentage: Number(form.discountPercentage) || 0,
          offerLabel: form.offerLabel,
          ...(form.minNegotiablePrice !== "" ? { minNegotiablePrice: Number(form.minNegotiablePrice) } : {}),
          imageUrl: imageUrls[0] || "",
          images: imageUrls,
          description: form.description,
          story: form.story,
          highlights: form.highlightsText,
          seoKeywords: form.seoKeywordsText
        };
      }

      if (editingId) {
        await sellerService.updateProduct(editingId, payload);
        showToast("Product updated! Rejected products return to PENDING review.", "success");
      } else {
        await sellerService.createProduct(payload);
        showToast("Product submitted for Admin approval!", "success");
      }
      resetForm();
      fetchProducts(filterStatus);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save product.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleResubmit = async (id) => {
    try {
      await sellerService.resubmitProduct(id);
      showToast("Product resubmitted for admin approval!", "success");
      fetchProducts(filterStatus);
    } catch (err) {
      showToast(err.response?.data?.message || "Could not resubmit product.", "error");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Deactivate this product listing?")) return;
    try {
      await sellerService.deleteProduct(id);
      showToast("Product removed.", "info");
      fetchProducts(filterStatus);
    } catch (err) {
      showToast(err.response?.data?.message || "Delete failed.", "error");
    }
  };

  return (
    <SellerLayout
      title={isInventoryView ? "Inventory Management" : "My Products"}
      subtitle={
        isInventoryView
          ? "Update available stock levels across your submitted corporate gift catalog."
          : "Submit eco-friendly products for approval, monitor rejection feedback, and manage inventory."
      }
      actions={
        <button
          type="button"
          className="btn btn-accent"
          onClick={() => {
            if (showForm) resetForm();
            else setManualOpen(true);
          }}
        >
          {showForm ? "Close Form" : "+ Add Product"}
        </button>
      }
    >
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        {[
          { label: "All", val: "" },
          { label: "Pending Approval", val: "PENDING" },
          { label: "Approved", val: "APPROVED" },
          { label: "Rejected", val: "REJECTED" }
        ].map((tab) => (
          <button
            key={tab.val || "ALL"}
            type="button"
            className={`btn btn-sm ${filterStatus === tab.val ? "btn-primary" : "btn-outline"}`}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              if (tab.val) next.set("status", tab.val);
              else next.delete("status");
              setSearchParams(next, { replace: true });
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="surface-card"
          style={{ padding: 24, marginBottom: 24, display: "grid", gap: 14 }}
        >
          <h2 style={{ fontSize: 20 }}>{editingId ? "Edit Seller Product" : "Submit New Product"}</h2>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Product Name *</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Category *</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Brand</label>
              <input
                name="brand"
                value={form.brand}
                onChange={handleChange}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Selling Price (₹) *</label>
              <input
                name="price"
                type="number"
                min="1"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                required
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>MRP / Original Price (₹)</label>
              <input
                name="originalPrice"
                type="number"
                min="0"
                step="0.01"
                value={form.originalPrice}
                onChange={handleChange}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Stock Quantity *</label>
              <input
                name="stock"
                type="number"
                min="0"
                value={form.stock}
                onChange={handleChange}
                required
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Material</label>
              <input
                name="material"
                value={form.material}
                onChange={handleChange}
                placeholder="Bamboo, Cork, Jute..."
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Eco Score (0-100)</label>
              <input
                name="sustainabilityScore"
                type="number"
                min="0"
                max="100"
                value={form.sustainabilityScore}
                onChange={handleChange}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700 }}>
              Image URLs (one per line or comma-separated for multi-image gallery)
            </label>
            <textarea
              name="imagesText"
              rows="2"
              value={form.imagesText}
              onChange={handleChange}
              placeholder="https://images.unsplash.com/..."
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700 }}>Upload Multiple Product Images (optional)</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              style={{ display: "block", marginTop: 6 }}
            />
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Description</label>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={aiBusy || !form.name.trim()}
                onClick={async () => {
                  setAiBusy(true);
                  try {
                    const res = await sellerService.generateStory({
                      name: form.name,
                      category: form.category,
                      material: form.material,
                      price: form.price
                    });
                    setAiStoryResult(res);
                    setForm((prev) => ({
                      ...prev,
                      description: res.description || prev.description,
                      story: res.story || prev.story,
                      highlightsText: Array.isArray(res.highlights) ? res.highlights.join(", ") : prev.highlightsText,
                      seoKeywordsText: Array.isArray(res.seoKeywords) ? res.seoKeywords.join(", ") : prev.seoKeywordsText
                    }));
                    showToast("AI Story, Description, Highlights & SEO populated!", "success");
                  } catch {
                    showToast("AI story generation failed.", "error");
                  } finally {
                    setAiBusy(false);
                  }
                }}
              >
                {aiBusy ? "Generating..." : "✦ AI Generate Story & Copy"}
              </button>
            </div>
            <textarea
              name="description"
              rows="3"
              value={form.description}
              onChange={handleChange}
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Seller Discount (%)</label>
              <input name="discountPercentage" type="number" min="0" max="90" value={form.discountPercentage} onChange={handleChange} style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }} />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Offer Badge Label</label>
              <input name="offerLabel" value={form.offerLabel} onChange={handleChange} placeholder="Festive 15% Off" style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }} />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Min Negotiable Price (₹)</label>
              <input name="minNegotiablePrice" type="number" min="0" value={form.minNegotiablePrice} onChange={handleChange} placeholder="Optional floor price" style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700 }}>Product Story (Editable AI Narrative)</label>
            <textarea name="story" rows="2" value={form.story} onChange={handleChange} style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }} />
          </div>

          {aiStoryResult && (
            <div style={{ padding: 12, borderRadius: 12, background: "#FAF7F2", border: "1px solid #E5DDD0", fontSize: 12.5 }}>
              <strong>Marketing Caption:</strong> {aiStoryResult.marketingCaption}
              {aiStoryResult.suggestedTitles?.length > 0 && (
                <div style={{ marginTop: 4 }}>
                  <strong>Title Ideas:</strong> {aiStoryResult.suggestedTitles.join(" | ")}
                </div>
              )}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Sustainable Packaging Info</label>
              <input
                name="packagingInfo"
                value={form.packagingInfo}
                onChange={handleChange}
                placeholder="FSC kraft box, zero-plastic..."
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Environmental Certification (if verified)</label>
              <input
                name="certification"
                value={form.certification}
                onChange={handleChange}
                placeholder="e.g. FSC Certified, GOTS Organic"
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600 }}>
              <input
                type="checkbox"
                name="ecoFriendly"
                checked={form.ecoFriendly}
                onChange={handleChange}
              />
              Certified Eco-Friendly Sustainable Product
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600 }}>
              <input
                type="checkbox"
                name="isReusable"
                checked={form.isReusable}
                onChange={handleChange}
              />
              Reusable / Refillable
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600 }}>
              <input
                type="checkbox"
                name="isBiodegradable"
                checked={form.isBiodegradable}
                onChange={handleChange}
              />
              Biodegradable
            </label>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update & Submit" : "Submit for Approval"}
            </button>
            <button type="button" className="btn btn-outline" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading seller catalog...</div>
      ) : products.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No products found in this status</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 6 }}>
            Click &quot;+ Add Product&quot; to submit a product for admin review.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {products.map((p) => {
            const badge = STATUS_BADGE[p.approvalStatus] || STATUS_BADGE.PENDING;
            return (
              <div
                key={p.id}
                className="surface-card"
                style={{
                  padding: 18,
                  display: "grid",
                  gridTemplateColumns: "84px 1fr auto",
                  gap: 18,
                  alignItems: "center"
                }}
              >
                <img
                  src={resolveProductImage(p)}
                  alt={p.name}
                  style={{ width: 84, height: 84, objectFit: "cover", borderRadius: 14 }}
                />

                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 17 }}>{p.name}</strong>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 800,
                        background: badge.bg,
                        color: badge.color
                      }}
                    >
                      {p.approvalStatus || "PENDING"}
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, color: "var(--text-subtle)", marginTop: 4 }}>
                    {p.category} · ₹{Number(p.price).toLocaleString("en-IN")} · Stock: {p.availableStock ?? p.stock ?? 0} ·{" "}
                    {Array.isArray(p.images) ? p.images.length : 1} image(s)
                  </div>
                  {p.approvalStatus === "REJECTED" && p.rejectionReason && (
                    <div
                      style={{
                        marginTop: 8,
                        padding: "8px 12px",
                        borderRadius: 10,
                        background: "#fef2f2",
                        color: "#991b1b",
                        fontSize: 13
                      }}
                    >
                      <strong>Rejection Reason:</strong> {p.rejectionReason}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input
                      type="number"
                      min={0}
                      aria-label={`Stock for ${p.name}`}
                      value={
                        stockDrafts[p.id] !== undefined
                          ? stockDrafts[p.id]
                          : (p.availableStock ?? p.stock ?? 0)
                      }
                      onChange={(e) =>
                        setStockDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      style={{
                        width: 78,
                        padding: "6px 8px",
                        borderRadius: 8,
                        border: "1px solid var(--border)",
                        fontSize: 13
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleQuickStockSave(p)}
                    >
                      Save Stock
                    </button>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEdit(p)}>
                    Edit
                  </button>
                  {p.approvalStatus === "REJECTED" && (
                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      onClick={() => handleResubmit(p.id)}
                    >
                      Resubmit
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: "#dc2626", borderColor: "#fecaca" }}
                    onClick={() => handleDelete(p.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SellerLayout>
  );
}
