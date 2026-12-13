import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import sellerService from "../services/sellerService";
import SellerLayout from "./SellerLayout";

export default function SellerOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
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

  return (
    <SellerLayout
      title="Seller Orders"
      subtitle="Fulfill orders containing your approved products."
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No orders for your products yet</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 6 }}>
            Once buyers purchase your approved products, they will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {orders.map((order) => (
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
                    Customer: {order.customerName} · Delivery: {order.deliveryAddress}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="pill-badge" style={{ background: "#e0e7ff", color: "#3730a3" }}>
                    Payment: {order.paymentStatus}
                  </span>
                  <span className="pill-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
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
                    background: "#F7EFE5",
                    border: "1px solid #C99A45",
                    marginBottom: 12,
                    fontSize: 12.5
                  }}
                >
                  <strong style={{ color: "#064B35", display: "block", marginBottom: 4 }}>
                    🎁 Gift Packing Instructions ({order.giftCustomizationSnapshot.wrapStyle} · {order.giftCustomizationSnapshot.boxSize})
                  </strong>
                  <div>
                    To: <strong>{order.giftCustomizationSnapshot.recipientName || "Recipient"}</strong> · From:{" "}
                    <strong>{order.giftCustomizationSnapshot.senderName || order.customerName}</strong> · Occasion:{" "}
                    {order.giftCustomizationSnapshot.occasion || "Custom"}
                  </div>
                  {order.giftCustomizationSnapshot.greetingMessage && (
                    <div>Card Note: “{order.giftCustomizationSnapshot.greetingMessage}”</div>
                  )}
                  {order.giftCustomizationSnapshot.decorations?.length > 0 && (
                    <div>Decorations: {order.giftCustomizationSnapshot.decorations.join(", ")}</div>
                  )}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <strong style={{ fontSize: 16 }}>
                  Your Items Subtotal: ₹{Number(order.sellerSubtotal || 0).toLocaleString("en-IN")}
                </strong>

                <div style={{ display: "flex", gap: 8 }}>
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
                      className="btn btn-accent btn-sm"
                      onClick={() => handleStatusUpdate(order.id, "SHIPPED")}
                    >
                      Mark Shipped
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </SellerLayout>
  );
}
