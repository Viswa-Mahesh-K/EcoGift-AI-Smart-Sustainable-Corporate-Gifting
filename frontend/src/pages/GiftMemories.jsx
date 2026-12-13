import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import memoryService from "../services/memoryService";

export default function GiftMemories() {
  const { shareToken } = useParams();
  const { showToast } = useStore();

  const [memories, setMemories] = useState([]);
  const [purchasedOrders, setPurchasedOrders] = useState([]);
  const [sharedMemory, setSharedMemory] = useState(null);
  const [form, setForm] = useState({
    title: "",
    recipientName: "",
    occasion: "Anniversary",
    giftDate: new Date().toISOString().slice(0, 10),
    personalMessage: "",
    orderId: ""
  });
  const [photos, setPhotos] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadVault = async () => {
    if (!authService.isLoggedIn()) return;
    try {
      const res = await memoryService.getMyMemories();
      setMemories(res.memories || []);
      setPurchasedOrders(res.purchasedOrders || []);
    } catch {
      showToast("Unable to load Gift Memory Vault.", "error");
    }
  };

  useEffect(() => {
    let active = true;
    if (shareToken) {
      memoryService
        .getSharedMemory(shareToken)
        .then((res) => {
          if (active) setSharedMemory(res.memory || res.data);
        })
        .catch(() => {
          if (active) showToast("Shared memory link invalid or expired.", "error");
        });
      return () => {
        active = false;
      };
    }

    if (authService.isLoggedIn()) {
      memoryService
        .getMyMemories()
        .then((res) => {
          if (!active) return;
          setMemories(res.memories || []);
          setPurchasedOrders(res.purchasedOrders || []);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [shareToken, showToast]);

  if (shareToken) {
    return (
      <main className="page-shell" style={{ maxWidth: 680 }}>
        {!sharedMemory ? (
          <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
            Loading shared memory card...
          </div>
        ) : (
          <article className="surface-card" style={{ padding: 32, border: "2px solid var(--lavender)" }}>
            <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 10 }}>
              Shared Gift Memory Card · {sharedMemory.occasion}
            </span>
            <h1 style={{ fontSize: 30, marginBottom: 6 }}>{sharedMemory.title}</h1>
            <p style={{ color: "var(--text-subtle)", marginBottom: 16 }}>
              Gifted to <strong>{sharedMemory.recipientName}</strong> on{" "}
              {new Date(sharedMemory.giftDate).toLocaleDateString("en-IN")}
            </p>
            {sharedMemory.personalMessage && (
              <blockquote style={{ padding: 16, borderRadius: 14, background: "var(--cream)", fontStyle: "italic", marginBottom: 16 }}>
                &ldquo;{sharedMemory.personalMessage}&rdquo;
              </blockquote>
            )}
            {sharedMemory.itemsSummary?.length > 0 && (
              <div style={{ fontSize: 13.5, marginBottom: 12 }}>
                <strong>Gifts Included:</strong> {sharedMemory.itemsSummary.join(", ")}
              </div>
            )}
          </article>
        )}
      </main>
    );
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let payload;
      if (photos.length) {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
        photos.forEach((f) => fd.append("images", f));
        payload = fd;
      } else {
        payload = {
          ...form,
          ...(form.orderId ? { orderId: form.orderId } : {})
        };
        if (!payload.orderId) delete payload.orderId;
      }

      await memoryService.createMemory(payload);
      showToast("Gift memory card saved to your private vault!", "success");
      setForm((p) => ({ ...p, title: "", recipientName: "", personalMessage: "", orderId: "" }));
      setPhotos([]);
      loadVault();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save memory.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleShare = async (m) => {
    try {
      const res = await memoryService.toggleShare(m.id, !m.isPublicShared);
      const updated = res.memory || res.data;
      setMemories((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
      if (updated.isPublicShared && updated.shareToken) {
        const link = `${window.location.origin}/memory/shared/${updated.shareToken}`;
        navigator.clipboard?.writeText(link).catch(() => {});
        showToast("Memory share link copied!", "success");
      } else {
        showToast("Sharing disabled for this memory card.", "info");
      }
    } catch {
      showToast("Unable to update sharing settings.", "error");
    }
  };

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Digital Gift Memory Vault
        </span>
        <h1 style={{ fontSize: 32 }}>My Gift Memories</h1>
        <p style={{ color: "var(--text-subtle)" }}>
          Preserve recipient occasions, gift photographs, and heartfelt notes on a private gifting timeline.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 24, alignItems: "start" }}>
        <form onSubmit={handleCreate} className="surface-card" style={{ padding: 24, display: "grid", gap: 12 }}>
          <h2 style={{ fontSize: 20 }}>Create Memory Card</h2>
          <input
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Memory Title (e.g., Diwali Leadership Celebration) *"
            required
            style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <input
            value={form.recipientName}
            onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))}
            placeholder="Recipient Name *"
            required
            style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <input
              value={form.occasion}
              onChange={(e) => setForm((p) => ({ ...p, occasion: e.target.value }))}
              placeholder="Occasion *"
              required
              style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
            />
            <input
              type="date"
              value={form.giftDate}
              onChange={(e) => setForm((p) => ({ ...p, giftDate: e.target.value }))}
              style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
            />
          </div>
          {purchasedOrders.length > 0 && (
            <select
              value={form.orderId}
              onChange={(e) => setForm((p) => ({ ...p, orderId: e.target.value }))}
              style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
            >
              <option value="">Optional: Link Purchased Order</option>
              {purchasedOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} (₹{o.totalAmount})
                </option>
              ))}
            </select>
          )}
          <textarea
            rows={3}
            value={form.personalMessage}
            onChange={(e) => setForm((p) => ({ ...p, personalMessage: e.target.value }))}
            placeholder="Personal message or unboxing memory..."
            style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <div>
            <label style={{ fontSize: 12.5, fontWeight: 700 }}>Gift Photographs (optional)</label>
            <input type="file" accept="image/*" multiple onChange={(e) => setPhotos(Array.from(e.target.files || []))} style={{ display: "block", marginTop: 4 }} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving Memory..." : "Save to Memory Vault →"}
          </button>
        </form>

        <div style={{ display: "grid", gap: 16 }}>
          <div className="surface-card" style={{ padding: 22 }}>
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>Gifting Timeline ({memories.length})</h2>
            {memories.length === 0 ? (
              <p style={{ color: "var(--text-subtle)" }}>No memory cards saved yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {memories.map((m) => (
                  <div key={m.id} style={{ padding: 16, borderRadius: 14, background: "var(--cream)", border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <strong style={{ fontSize: 17 }}>{m.title}</strong>
                      <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)" }}>
                        {m.occasion} · {new Date(m.giftDate).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--text-subtle)", margin: "4px 0 8px" }}>
                      Recipient: <strong>{m.recipientName}</strong>
                      {m.itemsSummary?.length > 0 && ` · Gifts: ${m.itemsSummary.join(", ")}`}
                    </div>
                    {m.personalMessage && <p style={{ fontSize: 13.5, fontStyle: "italic" }}>&ldquo;{m.personalMessage}&rdquo;</p>}
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleShare(m)}>
                        {m.isPublicShared ? "🔗 Copy/Disable Share Link" : "Share Memory Card"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: "#dc2626" }}
                        onClick={async () => {
                          await memoryService.deleteMemory(m.id);
                          loadVault();
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {purchasedOrders.length > 0 && (
            <div className="surface-card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 17, marginBottom: 10 }}>Recent Purchased Gifts</h3>
              <div style={{ display: "grid", gap: 8 }}>
                {purchasedOrders.slice(0, 5).map((o) => (
                  <div key={o.id} style={{ fontSize: 13, padding: 8, borderRadius: 8, background: "var(--cream)" }}>
                    <strong>{o.orderNumber}</strong> — {(o.items || []).map((i) => i.productName).join(", ")} (₹{o.totalAmount})
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
