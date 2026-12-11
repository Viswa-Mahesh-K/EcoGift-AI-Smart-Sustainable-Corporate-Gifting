import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import orderService from "../services/orderService";
import returnService from "../services/returnService";

const REASONS = ["DAMAGED", "WRONG_ITEM", "QUALITY_ISSUE", "MISSING_PARTS", "NOT_AS_DESCRIBED", "OTHER"];

export default function Returns() {
  const [searchParams] = useSearchParams();
  const initialOrderId = searchParams.get("orderId") || "";
  const { showToast } = useStore();

  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [orderId, setOrderId] = useState(initialOrderId);
  const [productId, setProductId] = useState("");
  const [reason, setReason] = useState("DAMAGED");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    if (!authService.isLoggedIn()) return;
    const [ordRes, retRes] = await Promise.all([
      orderService.getMyOrders().catch(() => ({ orders: [] })),
      returnService.getReturns().catch(() => ({ returns: [] }))
    ]);
    const ordList = ordRes.orders || ordRes.data?.orders || [];
    setOrders(ordList);
    setReturns(retRes.returns || []);
  };

  useEffect(() => {
    if (!authService.isLoggedIn()) return;
    let active = true;
    Promise.all([
      orderService.getMyOrders().catch(() => ({ orders: [] })),
      returnService.getReturns().catch(() => ({ returns: [] }))
    ]).then(([ordRes, retRes]) => {
      if (!active) return;
      const ordList = ordRes.orders || ordRes.data?.orders || [];
      setOrders(ordList);
      const chosen = ordList.find((o) => o.id === initialOrderId) || ordList.find((o) => ["DELIVERED", "SHIPPED", "CONFIRMED"].includes(o.status));
      if (chosen) {
        setOrderId(chosen.id);
        if (chosen.items?.[0]) setProductId(String(chosen.items[0].productId));
      }
      setReturns(retRes.returns || []);
    });
    return () => {
      active = false;
    };
  }, [initialOrderId]);

  const activeOrder = orders.find((o) => o.id === orderId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let payload;
      if (files.length) {
        const fd = new FormData();
        fd.append("orderId", orderId);
        fd.append("productId", productId);
        fd.append("reason", reason);
        fd.append("description", description);
        files.forEach((f) => fd.append("images", f));
        payload = fd;
      } else {
        payload = { orderId, productId, reason, description };
      }

      await returnService.submitReturn(payload);
      showToast("Return request submitted! AI categorized your complaint for Admin review.", "success");
      setDescription("");
      setFiles([]);
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to submit return.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Smart Return & Exchange Assistant
        </span>
        <h1 style={{ fontSize: 32 }}>Returns, Exchanges & AI Triage</h1>
        <p style={{ color: "var(--text-subtle)" }}>
          Submit return details with supporting photos. AI categorizes the issue and recommends replacement/refund for authorized Admin review.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 24, alignItems: "start" }}>
        <form onSubmit={handleSubmit} className="surface-card" style={{ padding: 24, display: "grid", gap: 14 }}>
          <h2 style={{ fontSize: 20 }}>Request Return / Exchange</h2>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Eligible Order</label>
            <select
              value={orderId}
              onChange={(e) => {
                setOrderId(e.target.value);
                const ord = orders.find((o) => o.id === e.target.value);
                if (ord?.items?.[0]) setProductId(String(ord.items[0].productId));
              }}
              required
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              <option value="">Choose order...</option>
              {orders
                .filter((o) => ["DELIVERED", "SHIPPED", "CONFIRMED"].includes(o.status))
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} ({o.status})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Order Item</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              <option value="">Select product...</option>
              {(activeOrder?.items || []).map((it, idx) => (
                <option key={idx} value={String(it.productId)}>
                  {it.productName} (Qty {it.quantity} · ₹{it.totalPrice})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Return Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>{r.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Describe the Issue *</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain damage, defect, or wrong item details..."
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Supporting Photos (optional)</label>
            <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} style={{ display: "block", marginTop: 6 }} />
          </div>

          <button type="submit" className="btn btn-accent" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Return Request →"}
          </button>
        </form>

        <div className="surface-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>My Return Requests</h2>
          {returns.length === 0 ? (
            <p style={{ color: "var(--text-subtle)" }}>No return requests submitted yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {returns.map((r) => (
                <div key={r.id} style={{ padding: 14, borderRadius: 12, background: "var(--cream)", border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong>{r.returnNumber} — {r.productName}</strong>
                    <span className="pill-badge" style={{ background: "#fef3c7", color: "#92400e" }}>{r.status}</span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)", marginTop: 4 }}>
                    Order: {r.orderNumber} · AI Triage: {r.aiCategory} · Suggested: {r.aiSuggestedResolution}
                  </div>
                  <p style={{ fontSize: 13, marginTop: 6 }}>{r.description}</p>
                  {r.adminNote && (
                    <div style={{ fontSize: 12.5, marginTop: 6, color: "#065f46" }}>
                      <strong>Admin Decision ({r.resolutionType}):</strong> {r.adminNote}
                    </div>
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
