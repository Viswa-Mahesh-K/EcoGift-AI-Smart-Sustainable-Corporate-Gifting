import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import sellerService from "../services/sellerService";
import { formatDeliveryDate, formatOrderDate, formatOrderTime } from "../utils/dateFormat";
import SellerLayout from "./SellerLayout";

export default function SellerOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [dispatchDrafts, setDispatchDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const res = await sellerService.getOrders();
      setOrders(res.orders || res.content || []);
    } catch {
      showToast("Failed to load seller orders.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    sellerService
      .getOrders()
      .then((res) => {
        if (active) setOrders(res.orders || res.content || []);
      })
      .catch(() => {
        if (active) showToast("Failed to load seller orders.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleStatusUpdate = async (orderId, nextStatus) => {
    try {
      await sellerService.updateOrderStatus(orderId, nextStatus);
      showToast(`Order marked as ${nextStatus}`, "success");
      refresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update order status.", "error");
    }
  };

  const handleSaveDispatch = async (orderId) => {
    const draft = dispatchDrafts[orderId] || {};
    try {
      await sellerService.updateOrderDelivery(orderId, draft);
      showToast("Dispatch & tracking details updated.", "success");
      refresh();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update dispatch info.", "error");
    }
  };

  const getDraft = (order) =>
    dispatchDrafts[order.id] || {
      courierName: order.courierName || "",
      trackingNumber: order.trackingNumber || "",
      deliveryDate: order.deliveryDate ? String(order.deliveryDate).slice(0, 10) : ""
    };

  const setDraftField = (order, field, value) => {
    const cur = getDraft(order);
    setDispatchDrafts((prev) => ({
      ...prev,
      [order.id]: { ...cur, [field]: value }
    }));
  };

  return (
    <SellerLayout
      title="Seller Orders"
      subtitle="Accept or reject incoming orders, progress fulfillment statuses, and update dispatch tracking."
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No orders for your products yet</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 6 }}>
            Once buyers purchase your approved products, they will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {orders.map((order) => {
            const draft = getDraft(order);
            return (
              <div key={order.id} className="surface-card" style={{ padding: 22 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                    marginBottom: 14
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 17 }}>{order.orderNumber}</strong>
                    <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>
                      Customer: {order.customerName} · Address: {order.deliveryAddress}
                    </div>
                    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12.5, color: "#102038", marginTop: 4 }}>
                      <span><strong>Order Date:</strong> {formatOrderDate(order.orderDate || order.createdAt)}</span>
                      <span><strong>Order Time:</strong> {formatOrderTime(order.orderDate || order.createdAt)}</span>
                      <span><strong>Required Delivery:</strong> {formatDeliveryDate(order.deliveryDate)}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span className="pill-badge" style={{ background: "#FAF7F2", color: "#102038", border: "1px solid #E5DDD0" }}>
                      Payment: {order.paymentStatus}
                    </span>
                    <span className="pill-badge" style={{ background: "#F3EDE2", color: "#9E7B3B" }}>
                      {order.status}
                    </span>
                  </div>
                </div>

                <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={`${order.id}-${idx}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "8px 12px",
                        borderRadius: 10,
                        background: "var(--cream)"
                      }}
                    >
                      <span>
                        {item.productName} × {item.quantity}
                        {item.customizationSummary ? ` (${item.customizationSummary})` : ""}
                      </span>
                      <strong>₹{Number(item.totalPrice).toLocaleString("en-IN")}</strong>
                    </div>
                  ))}
                </div>

                {order.giftCustomizationSnapshot && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      background: "#FAF7F2",
                      border: "1px solid #C8A45D",
                      marginBottom: 12,
                      fontSize: 12.5
                    }}
                  >
                    <strong style={{ color: "#102038", display: "block", marginBottom: 4 }}>
                      🎁 Gift Packing Instructions ({order.giftCustomizationSnapshot.wrapStyle} ·{" "}
                      {order.giftCustomizationSnapshot.boxSize})
                    </strong>
                    <div>
                      To: <strong>{order.giftCustomizationSnapshot.recipientName || "Recipient"}</strong>{" "}
                      · From:{" "}
                      <strong>{order.giftCustomizationSnapshot.senderName || order.customerName}</strong>{" "}
                      · Occasion: {order.giftCustomizationSnapshot.occasion || "Custom"}
                    </div>
                    {order.giftCustomizationSnapshot.greetingMessage && (
                      <div>Card Note: “{order.giftCustomizationSnapshot.greetingMessage}”</div>
                    )}
                    {order.giftCustomizationSnapshot.decorations?.length > 0 && (
                      <div>Decorations: {order.giftCustomizationSnapshot.decorations.join(", ")}</div>
                    )}
                  </div>
                )}

                {order.status !== "CANCELLED" && order.status !== "DELIVERED" && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr auto",
                      gap: 8,
                      marginBottom: 14,
                      padding: 12,
                      borderRadius: 12,
                      background: "#FAF7F2",
                      border: "1px solid #E5DDD0"
                    }}
                  >
                    <input
                      placeholder="Courier Name (e.g. BlueDart)"
                      value={draft.courierName}
                      onChange={(e) => setDraftField(order, "courierName", e.target.value)}
                      style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)", fontSize: 12.5 }}
                    />
                    <input
                      placeholder="Tracking Number"
                      value={draft.trackingNumber}
                      onChange={(e) => setDraftField(order, "trackingNumber", e.target.value)}
                      style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)", fontSize: 12.5 }}
                    />
                    <input
                      type="date"
                      value={draft.deliveryDate}
                      onChange={(e) => setDraftField(order, "deliveryDate", e.target.value)}
                      style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)", fontSize: 12.5 }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleSaveDispatch(order.id)}
                    >
                      Save Tracking
                    </button>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10
                  }}
                >
                  <strong style={{ fontSize: 16 }}>
                    Your Items Subtotal: ₹{Number(order.sellerSubtotal || 0).toLocaleString("en-IN")}
                  </strong>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {order.status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleStatusUpdate(order.id, "CONFIRMED")}
                        >
                          Accept Order
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleStatusUpdate(order.id, "CANCELLED")}
                        >
                          Reject Order
                        </button>
                      </>
                    )}
                    {["PENDING", "CONFIRMED"].includes(order.status) && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleStatusUpdate(order.id, "PROCESSING")}
                      >
                        Mark Processing
                      </button>
                    )}
                    {["CONFIRMED", "PROCESSING"].includes(order.status) && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleStatusUpdate(order.id, "PACKED")}
                      >
                        Mark Packed
                      </button>
                    )}
                    {["CONFIRMED", "PROCESSING", "PACKED"].includes(order.status) && (
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={() => handleStatusUpdate(order.id, "SHIPPED")}
                      >
                        Mark Shipped
                      </button>
                    )}
                    {order.status === "SHIPPED" && (
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        onClick={() => handleStatusUpdate(order.id, "OUT_FOR_DELIVERY")}
                      >
                        Out for Delivery
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SellerLayout>
  );
}
