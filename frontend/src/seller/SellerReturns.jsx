import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import returnService from "../services/returnService";
import SellerLayout from "./SellerLayout";

export default function SellerReturns() {
  const { showToast } = useStore();
  const [returns, setReturns] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);

  const loadList = async () => {
    try {
      const res = await returnService.getReturns();
      setReturns(res.returns || []);
    } catch {
      showToast("Failed to load seller returns.", "error");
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

  const handleSubmitNote = async (id) => {
    const note = notes[id] || "";
    if (!note.trim()) {
      showToast("Enter seller inspection feedback.", "warning");
      return;
    }
    try {
      await returnService.addSellerNote(id, note);
      showToast("Seller inspection note saved.", "success");
      loadList();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save note.", "error");
    }
  };

  return (
    <SellerLayout
      title="Return Requests"
      subtitle="Review buyer return reasons and submit inspection notes for Admin resolution."
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading return requests...</div>
      ) : returns.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No return requests on your listings</h3>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {returns.map((r) => (
            <div key={r.id} className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <strong>{r.returnNumber} — {r.productName}</strong>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>
                    Order: {r.orderNumber} · Reason: {r.reason} · AI Triage: {r.aiCategory} ({r.aiSuggestedResolution})
                  </div>
                </div>
                <span className="pill-badge" style={{ background: "#fef3c7", color: "#92400e" }}>{r.status}</span>
              </div>
              <p style={{ fontSize: 13.5, marginTop: 8 }}>{r.description}</p>
              {r.sellerNote && (
                <div style={{ fontSize: 13, marginTop: 6, color: "#1d4ed8" }}>
                  <strong>Your Note:</strong> {r.sellerNote}
                </div>
              )}
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <input
                  value={notes[r.id] || ""}
                  onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))}
                  placeholder="Add seller verification / replacement readiness note..."
                  style={{ flex: 1, padding: 9, borderRadius: 8, border: "1px solid var(--border)" }}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSubmitNote(r.id)}>
                  Save Feedback
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SellerLayout>
  );
}
