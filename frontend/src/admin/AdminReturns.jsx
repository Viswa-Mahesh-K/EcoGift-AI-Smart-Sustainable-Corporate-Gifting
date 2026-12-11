import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import returnService from "../services/returnService";
import AdminLayout from "./AdminLayout";

export default function AdminReturns() {
  const { showToast } = useStore();
  const [returns, setReturns] = useState([]);
  const [adminNotes, setAdminNotes] = useState({});
  const [loading, setLoading] = useState(true);

  const loadList = async () => {
    try {
      const res = await returnService.getReturns();
      setReturns(res.returns || []);
    } catch {
      showToast("Failed to load return queue.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    returnService
      .getReturns()
      .then((res) => {
        if (active) setReturns(res.returns || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const processReturn = async (id, status, resolutionType) => {
    try {
      await returnService.adminProcessReturn(id, {
        status,
        resolutionType,
        adminNote: adminNotes[id] || `Processed by Admin as ${status}`
      });
      showToast(`Return updated to ${status}`, "success");
      loadList();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to process return.", "error");
    }
  };

  return (
    <AdminLayout
      title="Returns & Refunds Queue"
      subtitle="Authorize financial refunds or replacement dispatches after reviewing AI triage and seller notes."
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading return requests...</div>
      ) : returns.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No return requests right now</h3>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {returns.map((r) => (
            <div key={r.id} className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <strong style={{ fontSize: 17 }}>{r.returnNumber} — {r.productName}</strong>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>
                    Buyer: {r.buyerId?.name || "Buyer"} · Order: {r.orderNumber} · Amount: ₹{r.itemTotalAmount} · AI Triage: {r.aiCategory} ({r.aiSuggestedResolution})
                  </div>
                </div>
                <span className="pill-badge" style={{ background: "#ede9fe", color: "#5b21b6" }}>{r.status}</span>
              </div>
              <p style={{ fontSize: 13.5, marginTop: 8 }}>{r.description}</p>
              {r.sellerNote && (
                <div style={{ fontSize: 13, marginTop: 4, color: "#1d4ed8" }}>
                  <strong>Seller Note:</strong> {r.sellerNote}
                </div>
              )}

              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  value={adminNotes[r.id] || ""}
                  onChange={(e) => setAdminNotes((p) => ({ ...p, [r.id]: e.target.value }))}
                  placeholder="Admin resolution note..."
                  style={{ flex: 1, minWidth: 220, padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => processReturn(r.id, "REPLACEMENT_DISPATCHED", "REPLACEMENT")}>
                  Approve Replacement
                </button>
                <button type="button" className="btn btn-accent btn-sm" onClick={() => processReturn(r.id, "REFUND_PROCESSED", "REFUND")}>
                  Authorize Refund
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => processReturn(r.id, "REJECTED", "REJECTED")}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
