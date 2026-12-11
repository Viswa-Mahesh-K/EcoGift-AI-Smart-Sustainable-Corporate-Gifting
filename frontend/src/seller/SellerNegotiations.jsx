import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import negotiationService from "../services/negotiationService";
import SellerLayout from "./SellerLayout";

export default function SellerNegotiations() {
  const { showToast } = useStore();
  const [negotiations, setNegotiations] = useState([]);
  const [counterMap, setCounterMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadList = async () => {
    try {
      const res = await negotiationService.getMyNegotiations();
      setNegotiations(res.negotiations || []);
    } catch {
      showToast("Failed to load seller negotiations.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    negotiationService
      .getMyNegotiations()
      .then((res) => {
        if (active) setNegotiations(res.negotiations || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRespond = async (id, action) => {
    try {
      const counterPrice = counterMap[id];
      await negotiationService.sellerRespond(id, {
        action,
        ...(action === "COUNTER" ? { counterPrice: Number(counterPrice) } : {})
      });
      showToast(`Offer ${action.toLowerCase()}ed!`, "success");
      loadList();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to respond.", "error");
    }
  };

  return (
    <SellerLayout
      title="Price Negotiations"
      subtitle="Accept, reject, or counter buyer price offers within your configured thresholds."
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading negotiations...</div>
      ) : negotiations.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No buyer price offers yet</h3>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {negotiations.map((neg) => (
            <div key={neg.id} className="surface-card" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <strong style={{ fontSize: 17 }}>{neg.productName}</strong>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>
                    Buyer: {neg.buyerId?.name || "Buyer"} · Qty: {neg.quantity} · Listed: ₹{neg.originalUnitPrice} · Offer: ₹{neg.buyerOfferPrice}
                  </div>
                </div>
                <span className="pill-badge" style={{ background: "#ede9fe", color: "#5b21b6" }}>{neg.status}</span>
              </div>

              {["PENDING_SELLER", "COUNTERED"].includes(neg.status) && (
                <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleRespond(neg.id, "ACCEPT")}>
                    Accept (₹{neg.buyerOfferPrice})
                  </button>
                  <input
                    type="number"
                    placeholder="Counter ₹"
                    value={counterMap[neg.id] || ""}
                    onChange={(e) => setCounterMap((p) => ({ ...p, [neg.id]: e.target.value }))}
                    style={{ width: 120, padding: "7px 10px", borderRadius: 8, border: "1px solid var(--border)" }}
                  />
                  <button type="button" className="btn btn-accent btn-sm" onClick={() => handleRespond(neg.id, "COUNTER")}>
                    Send Counteroffer
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleRespond(neg.id, "REJECT")}>
                    Reject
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
