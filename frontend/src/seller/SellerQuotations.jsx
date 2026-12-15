import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import quotationService from "../services/quotationService";
import SellerLayout from "./SellerLayout";

export default function SellerQuotations() {
  const { showToast } = useStore();
  const [quotations, setQuotations] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadQuotes = async () => {
    try {
      const res = await quotationService.getAllQuotations();
      const list = res?.quotations || res?.data?.quotations || res?.content || [];
      setQuotations(Array.isArray(list) ? list : []);
    } catch {
      showToast("Failed to load seller quotation requests.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    quotationService
      .getAllQuotations()
      .then((res) => {
        if (!active) return;
        const list = res?.quotations || res?.data?.quotations || res?.content || [];
        setQuotations(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) showToast("Failed to load seller quotation requests.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleRespond = async (id, status) => {
    try {
      await quotationService.respondQuotationSeller(id, status, notesMap[id] || "");
      showToast(`Quotation marked as ${status}`, "success");
      loadQuotes();
    } catch (err) {
      showToast(err.response?.data?.message || "Could not respond to quotation.", "error");
    }
  };

  return (
    <SellerLayout
      title="Quotation Requests"
      subtitle="Review corporate buyer quotation requests containing your products and send responses."
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>
          Loading quotations...
        </div>
      ) : quotations.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No quotation requests for your products yet</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 6 }}>
            When corporate buyers generate quotations containing your approved products, they appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {quotations.map((q) => (
            <div key={q.id} className="surface-card" style={{ padding: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                <div>
                  <strong style={{ fontSize: 17 }}>{q.quotationNumber}</strong>
                  <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
                    Buyer: {q.buyer?.name || "Corporate Buyer"}{" "}
                    {q.buyer?.companyName ? `(${q.buyer.companyName})` : ""} · Valid until{" "}
                    {q.validUntil ? new Date(q.validUntil).toLocaleDateString("en-IN") : "N/A"}
                  </div>
                </div>
                <span className="pill-badge">{q.status}</span>
              </div>

              <div style={{ display: "grid", gap: 6, marginBottom: 12 }}>
                {(q.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      borderRadius: 10,
                      background: "var(--cream)",
                      fontSize: 13
                    }}
                  >
                    <span>
                      {item.productName} × {item.quantity} (₹{item.unitPrice}/unit)
                    </span>
                    <strong>₹{Number(item.totalPrice).toLocaleString("en-IN")}</strong>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 14 }}>
                  Grand Total: <strong>₹{Number(q.grandTotal || q.totalAmount || 0).toLocaleString("en-IN")}</strong>
                </span>
                {q.revisionNotes && (
                  <span style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
                    Notes: {q.revisionNotes}
                  </span>
                )}
              </div>

              {["DRAFT", "PENDING", "SENT", "REVISION_REQUESTED"].includes(q.status) && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <input
                    placeholder="Optional response / lead-time notes..."
                    value={notesMap[q.id] || ""}
                    onChange={(e) => setNotesMap((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    style={{ flex: 1, minWidth: 220, padding: "8px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
                  />
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleRespond(q.id, "SENT")}>
                    Confirm Quote Ready
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleRespond(q.id, "REVISION_REQUESTED")}>
                    Request Revision
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRespond(q.id, "REJECTED")}>
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </SellerLayout>
  );
}
