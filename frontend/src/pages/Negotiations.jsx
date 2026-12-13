import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import negotiationService from "../services/negotiationService";
import orderService from "../services/orderService";
import paymentService from "../services/paymentService";
import productService from "../services/productService";

export default function Negotiations() {
  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get("productId") || "";
  const navigate = useNavigate();
  const { showToast } = useStore();

  const [products, setProducts] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [productId, setProductId] = useState(initialProductId);
  const [quantity, setQuantity] = useState(5);
  const [offerPrice, setOfferPrice] = useState("");
  const [note, setNote] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!authService.isLoggedIn()) return;
    try {
      const res = await negotiationService.getMyNegotiations();
      setNegotiations(res.negotiations || []);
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
        if (!initialProductId && list[0]) setProductId(list[0].id);
      })
      .catch(() => {});

    if (authService.isLoggedIn()) {
      negotiationService
        .getMyNegotiations()
        .then((res) => {
          if (active) setNegotiations(res.negotiations || []);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [initialProductId]);

  const selectedProduct = products.find((p) => p.id === productId);

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    if (!authService.isLoggedIn()) {
      navigate("/login");
      return;
    }
    setSubmitting(true);
    try {
      await negotiationService.submitOffer({
        productId,
        quantity: Number(quantity),
        offerPrice: Number(offerPrice),
        note
      });
      showToast("Price offer submitted to seller!", "success");
      setOfferPrice("");
      setNote("");
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || "Offer could not be submitted.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCounterAction = async (id, action) => {
    try {
      await negotiationService.buyerRespond(id, action);
      showToast(`Counteroffer ${action.toLowerCase()}ed!`, "success");
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || "Action failed.", "error");
    }
  };

  const handleCheckoutAgreed = async (neg) => {
    const addr = deliveryAddress.trim() || window.prompt("Enter delivery address (min 5 chars):");
    if (!addr || addr.trim().length < 5) {
      showToast("Valid delivery address is required.", "warning");
      return;
    }
    try {
      const pid = neg.productId?.id || neg.productId?._id || neg.productId;
      const orderRes = await orderService.checkoutDirect({
        items: [{ productId: pid, quantity: neg.quantity, negotiationId: neg.id }],
        deliveryAddress: addr.trim(),
        paymentMethod: "SANDBOX"
      });
      const order = orderRes.order || orderRes.data;
      const cfg = await paymentService.getConfig();
      if (!cfg?.configured && cfg?.sandboxAvailable) {
        await paymentService.completeSandboxPayment({ orderId: order.id, method: "SANDBOX_NEGOTIATED" });
      }
      showToast("Order placed using your verified negotiated price!", "success");
      navigate("/orders");
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to place negotiated order.", "error");
    }
  };

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Smart Price Negotiation
        </span>
        <h1 style={{ fontSize: 32 }}>Negotiate Bulk & Gift Pricing</h1>
        <p style={{ color: "var(--text-subtle)" }}>
          Submit an offer on any approved listing, review seller counteroffers, and lock agreed rates for checkout.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 24, alignItems: "start" }}>
        <form onSubmit={handleSubmitOffer} className="surface-card" style={{ padding: 24, display: "grid", gap: 14 }}>
          <h2 style={{ fontSize: 20 }}>Submit New Price Offer</h2>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Product</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ₹{p.effectivePrice ?? p.price}
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>
              Listed Unit Price: <strong>₹{selectedProduct.effectivePrice ?? selectedProduct.price}</strong>
            </div>
          )}

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Quantity</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Your Offer Price per Unit (₹)</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
              required
              placeholder="Enter target unit price"
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Optional Note</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Corporate team bulk gifting inquiry"
              style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <button type="submit" className="btn btn-accent" disabled={submitting}>
            {submitting ? "Sending Offer..." : "Submit Offer →"}
          </button>
        </form>

        <div className="surface-card" style={{ padding: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
            <h2 style={{ fontSize: 20 }}>Negotiation History</h2>
            <input
              placeholder="Delivery address for checkout..."
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              style={{ padding: "7px 10px", borderRadius: 8, border: "1px solid var(--border)", fontSize: 12.5 }}
            />
          </div>

          {negotiations.length === 0 ? (
            <p style={{ color: "var(--text-subtle)" }}>No negotiations yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {negotiations.map((neg) => (
                <div
                  key={neg.id}
                  style={{ padding: 14, borderRadius: 12, background: "var(--cream)", border: "1px solid var(--border)" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <strong>{neg.productName}</strong>
                    <span className="pill-badge" style={{ background: "#ede9fe", color: "#5b21b6" }}>
                      {neg.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)", margin: "6px 0" }}>
                    Qty: {neg.quantity} · Listed: ₹{neg.originalUnitPrice} · Your Offer: ₹{neg.buyerOfferPrice}
                    {neg.sellerCounterPrice ? ` · Counter: ₹${neg.sellerCounterPrice}` : ""}
                    {neg.finalAgreedPrice ? ` · Agreed: ₹${neg.finalAgreedPrice}` : ""}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                    {neg.status === "COUNTERED" && (
                      <>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleCounterAction(neg.id, "ACCEPT")}>
                          Accept Counter (₹{neg.sellerCounterPrice})
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleCounterAction(neg.id, "REJECT")}>
                          Decline
                        </button>
                      </>
                    )}
                    {neg.status === "ACCEPTED" && (
                      <button type="button" className="btn btn-accent btn-sm" onClick={() => handleCheckoutAgreed(neg)}>
                        Order at ₹{neg.finalAgreedPrice}/unit →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
