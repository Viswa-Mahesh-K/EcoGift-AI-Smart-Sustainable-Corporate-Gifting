import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import productService from "../services/productService";
import scheduledGiftService from "../services/scheduledGiftService";

const OCCASIONS = ["Birthday", "Anniversary", "Wedding", "Client Milestone", "Employee Work Anniversary", "Festive Surprise"];

export default function ScheduledGifts() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [scheduled, setScheduled] = useState([]);
  const [form, setForm] = useState({
    recipientName: "",
    recipientEmail: "",
    occasion: "Birthday",
    scheduledDate: "",
    reminderDaysBefore: 2,
    deliveryAddress: "",
    giftMessage: "",
    productId: "",
    quantity: 1
  });
  const [submitting, setSubmitting] = useState(false);

  const loadScheduled = async () => {
    if (!authService.isLoggedIn()) return;
    try {
      const res = await scheduledGiftService.getMyScheduled();
      setScheduled(res.scheduledGifts || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    productService
      .getAllProducts({ limit: 80 })
      .then((res) => {
        if (!active) return;
        const list = res.products || res.content || res.data?.products || [];
        setProducts(list);
        if (list[0]) setForm((p) => ({ ...p, productId: list[0].id }));
      })
      .catch(() => {});

    if (authService.isLoggedIn()) {
      scheduledGiftService
        .getMyScheduled()
        .then((res) => {
          if (active) setScheduled(res.scheduledGifts || []);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!authService.isLoggedIn()) return navigate("/login");
    setSubmitting(true);
    try {
      await scheduledGiftService.createScheduledGift({
        recipientName: form.recipientName,
        recipientEmail: form.recipientEmail,
        occasion: form.occasion,
        scheduledDate: form.scheduledDate,
        reminderDaysBefore: Number(form.reminderDaysBefore),
        deliveryAddress: form.deliveryAddress,
        giftMessage: form.giftMessage,
        items: [{ productId: form.productId, quantity: Number(form.quantity) || 1 }]
      });
      showToast("Future gift surprise scheduled with automated reminder!", "success");
      setForm((p) => ({ ...p, recipientName: "", giftMessage: "" }));
      loadScheduled();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to schedule gift.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await scheduledGiftService.cancelScheduledGift(id);
      showToast("Scheduled gift cancelled.", "info");
      loadScheduled();
    } catch (err) {
      showToast(err.response?.data?.message || "Cancel failed.", "error");
    }
  };

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Future Delivery Surprise & Occasion Reminders
        </span>
        <h1 style={{ fontSize: 32 }}>Schedule Upcoming Gifts</h1>
        <p style={{ color: "var(--text-subtle)" }}>
          Plan birthdays, anniversaries, and client milestones in advance. Our scheduler sends automatic reminders before dispatching your scheduled order.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 24, alignItems: "start" }}>
        <form onSubmit={handleSubmit} className="surface-card" style={{ padding: 24, display: "grid", gap: 12 }}>
          <h2 style={{ fontSize: 20 }}>Schedule New Surprise</h2>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Recipient Name *</label>
            <input
              value={form.recipientName}
              onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))}
              required
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Occasion *</label>
              <select
                value={form.occasion}
                onChange={(e) => setForm((p) => ({ ...p, occasion: e.target.value }))}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Delivery Date *</label>
              <input
                type="date"
                value={form.scheduledDate}
                onChange={(e) => setForm((p) => ({ ...p, scheduledDate: e.target.value }))}
                required
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.6fr 0.7fr", gap: 10 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Select Gift Product *</label>
              <select
                value={form.productId}
                onChange={(e) => setForm((p) => ({ ...p, productId: e.target.value }))}
                required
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
              <label style={{ fontSize: 13, fontWeight: 700 }}>Qty</label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Remind Me Before Delivery (Days)</label>
            <input
              type="number"
              min="0"
              max="30"
              value={form.reminderDaysBefore}
              onChange={(e) => setForm((p) => ({ ...p, reminderDaysBefore: e.target.value }))}
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Delivery Address *</label>
            <textarea
              rows={2}
              value={form.deliveryAddress}
              onChange={(e) => setForm((p) => ({ ...p, deliveryAddress: e.target.value }))}
              required
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Surprise Note</label>
            <input
              value={form.giftMessage}
              onChange={(e) => setForm((p) => ({ ...p, giftMessage: e.target.value }))}
              placeholder="Happy Birthday! Enjoy this sustainable surprise..."
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <button type="submit" className="btn btn-accent" disabled={submitting}>
            {submitting ? "Scheduling..." : "Schedule Future Surprise →"}
          </button>
        </form>

        <div className="surface-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>Upcoming Scheduled Gifts</h2>
          {scheduled.length === 0 ? (
            <p style={{ color: "var(--text-subtle)" }}>No scheduled gifts yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {scheduled.map((g) => (
                <div key={g.id} style={{ padding: 14, borderRadius: 12, background: "var(--cream)", border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong>
                      {g.occasion} for {g.recipientName}
                    </strong>
                    <span className="pill-badge" style={{ background: "#dbeafe", color: "#1d4ed8" }}>{g.status}</span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)", margin: "4px 0" }}>
                    Scheduled Date: {new Date(g.scheduledDate).toLocaleDateString("en-IN")} · Est. ₹
                    {Number(g.estimatedTotal).toLocaleString("en-IN")}
                  </div>
                  <div style={{ fontSize: 12.5 }}>{(g.items || []).map((i) => `${i.productName} ×${i.quantity}`).join(", ")}</div>
                  {["SCHEDULED", "REMINDER_SENT"].includes(g.status) && (
                    <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={() => handleCancel(g.id)}>
                      Cancel Schedule
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
