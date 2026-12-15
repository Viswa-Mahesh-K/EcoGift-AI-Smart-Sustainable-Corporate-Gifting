import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import orderService from "../services/orderService";
import paymentService from "../services/paymentService";
import { formatDeliveryDate, formatOrderDate, formatOrderTime } from "../utils/dateFormat";
import { resolveProductImage } from "../utils/productVisuals";
import { openRazorpayCheckout } from "../utils/razorpayCheckout";

const TIMELINE_STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];

const STATUS_STYLE = {
  PENDING: { bg: "#fef3c7", color: "#b45309" },
  APPROVED: { bg: "#dbeafe", color: "#1d4ed8" },
  CONFIRMED: { bg: "#dbeafe", color: "#1d4ed8" },
  PROCESSING: { bg: "#FAF7F2", color: "#9E7B3B" },
  PACKED: { bg: "#F3EDE2", color: "#102038" },
  SHIPPED: { bg: "#e0f2fe", color: "#0369a1" },
  OUT_FOR_DELIVERY: { bg: "#fef9c3", color: "#854d0e" },
  DELIVERED: { bg: "#d1fae5", color: "#065f46" },
  CANCELLED: { bg: "#fee2e2", color: "#b91c1c" }
};

const getStepIndex = (status) => {
  if (status === "APPROVED") return 1;
  const idx = TIMELINE_STEPS.indexOf(status);
  return idx >= 0 ? idx : 0;
};

export default function MyOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    orderService
      .getMyOrders()
      .then((res) => {
        const data = res.data;
        setOrders(Array.isArray(data) ? data : data?.orders || res.orders || []);
      })
      .catch(() => setError("Unable to load your orders. Please sign in."))
      .finally(() => setLoading(false));
  }, []);

  const cancelOrder = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;

    try {
      await orderService.cancelOrder(id);
      setOrders((prev) =>
        prev.map((order) =>
          order.id === id ? { ...order, status: "CANCELLED" } : order
        )
      );
      if (selectedOrder?.id === id) {
        setSelectedOrder((prev) => ({ ...prev, status: "CANCELLED" }));
      }
      showToast("Order cancelled and reserved inventory released", "info");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to cancel order.");
    }
  };

  const handlePayNow = async (order) => {
    try {
      const cfg = await paymentService.getConfig();
      if (!cfg?.configured) {
        if (cfg?.sandboxAvailable) {
          await paymentService.completeSandboxPayment({ orderId: order.id, method: "SANDBOX_TEST" });
          showToast("Sandbox test payment verified & confirmed!", "success");
          const res = await orderService.getMyOrders();
          const data = res.data;
          setOrders(Array.isArray(data) ? data : data?.orders || res.orders || []);
          return;
        }
        showToast("Razorpay is not configured on backend (.env).", "warning");
        return;
      }
      const rzpInit = await paymentService.createRazorpayOrder(order.id);
      const user = authService.getCurrentUser();
      await openRazorpayCheckout({
        keyId: rzpInit.keyId,
        razorpayOrder: rzpInit.razorpayOrder,
        order,
        user,
        onSuccess: async (rzpResponse) => {
          await paymentService.verifyRazorpayPayment({
            orderId: order.id,
            razorpayOrderId: rzpResponse.razorpay_order_id,
            razorpayPaymentId: rzpResponse.razorpay_payment_id,
            razorpaySignature: rzpResponse.razorpay_signature
          });
          showToast("Payment verified & confirmed!", "success");
          const res = await orderService.getMyOrders();
          const data = res.data;
          setOrders(Array.isArray(data) ? data : data?.orders || res.orders || []);
        },
        onFailure: async (errInfo) => {
          await paymentService
            .markPaymentFailure({
              orderId: order.id,
              razorpayOrderId: rzpInit.razorpayOrder.id,
              status: "FAILED",
              reason: errInfo?.description || "Payment failed."
            })
            .catch(() => {});
          showToast("Payment failed. Please retry.", "error");
        }
      });
    } catch (err) {
      showToast(err.response?.data?.message || err.message || "Unable to start payment.", "error");
    }
  };

  return (
    <main className="page-shell">
      <style>{`
        .orders-stack {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .order-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 22px;
          padding: 24px;
          box-shadow: var(--shadow-sm);
        }

        .order-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 16px;
        }

        .order-items-strip {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .order-mini-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          border-radius: 12px;
          background: var(--cream);
          border: 1px solid var(--border);
        }

        .order-mini-item img {
          width: 44px;
          height: 44px;
          border-radius: 8px;
          object-fit: cover;
        }

        .timeline-bar {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 8px;
          margin: 16px 0 18px;
        }

        .timeline-step {
          padding: 9px 8px;
          border-radius: 10px;
          background: #f1f5f9;
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
          text-align: center;
        }

        .timeline-step.done {
          background: #102038;
          color: #FAF7F2;
          border: 1px solid rgba(200, 164, 93, 0.45);
        }

        .order-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.58);
          backdrop-filter: blur(4px);
          z-index: 2000;
          display: grid;
          place-items: center;
          padding: 20px;
        }

        .order-modal {
          background: #ffffff;
          border-radius: 24px;
          max-width: 560px;
          width: 100%;
          padding: 28px;
          box-shadow: var(--shadow-lg);
          max-height: 90vh;
          overflow-y: auto;
        }

        @media (max-width: 640px) {
          .timeline-bar {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>

      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Fulfillment & Tracking
        </span>
        <h1 style={{ fontSize: 32 }}>My Corporate Orders</h1>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <div className="skeleton" style={{ height: 260 }} />
      ) : orders.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 22,
            padding: 54,
            textAlign: "center",
            border: "1px dashed var(--border)"
          }}
        >
          <h3>You haven't placed any bulk orders yet</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 8 }}>
            Approve a quotation or checkout from your cart to track deliveries here.
          </p>
        </div>
      ) : (
        <div className="orders-stack">
          {orders.map((order) => {
            const st = STATUS_STYLE[order.status] || STATUS_STYLE.PENDING;
            const currentStep = getStepIndex(order.status);

            const handleDownloadInvoice = async (order) => {
    try {
      await orderService.downloadInvoicePDF(order.id, order.orderNumber || "invoice");
      showToast("Tax invoice PDF downloaded.", "success");
    } catch {
      showToast("Unable to download invoice PDF.", "error");
    }
  };

  return (
              <article className="order-card" key={order.id}>
                <div className="order-head">
                  <div>
                    <h2 style={{ fontSize: 20 }}>
                      {order.orderNumber || `Order #${order.id}`}
                    </h2>
                    <span style={{ fontSize: 13, color: "var(--text-subtle)", display: "block", marginTop: 4 }}>
                      Order Date: <strong>{formatOrderDate(order.createdAt || order.orderDate)}</strong> at{" "}
                      <strong>{formatOrderTime(order.createdAt || order.orderDate)}</strong> • Delivery Date:{" "}
                      <strong>{formatDeliveryDate(order.deliveryDate)}</strong>
                    </span>
                    <span style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
                      {order.deliveryAddress || "Corporate Delivery"}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 20, color: "var(--navy)" }}>
                      ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                    </strong>
                    <span
                      className="pill-badge"
                      style={{
                        background:
                          order.paymentStatus === "PAID"
                            ? "#dcfce7"
                            : order.paymentStatus === "FAILED"
                              ? "#fee2e2"
                              : "#f1f5f9",
                        color:
                          order.paymentStatus === "PAID"
                            ? "#166534"
                            : order.paymentStatus === "FAILED"
                              ? "#991b1b"
                              : "#334155"
                      }}
                    >
                      Pay: {order.paymentStatus || "PENDING"}
                    </span>
                    <span
                      className="pill-badge"
                      style={{ background: st.bg, color: st.color }}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>

                {Array.isArray(order.items) && order.items.length > 0 && (
                  <div className="order-items-strip">
                    {order.items.map((item, idx) => (
                      <div className="order-mini-item" key={`${item.productId}-${idx}`}>
                        <img
                          src={resolveProductImage({ name: item.productName })}
                          alt={item.productName}
                        />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{item.productName}</div>
                          <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>
                            Qty: {item.quantity} • ₹{item.totalPrice}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {order.status !== "CANCELLED" && (
                  <div className="timeline-bar">
                    {TIMELINE_STEPS.map((step, idx) => (
                      <div
                        key={step}
                        className={`timeline-step ${idx <= currentStep ? "done" : ""}`}
                      >
                        {idx <= currentStep ? "✓ " : ""}
                        {step}
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setSelectedOrder(order)}
                  >
                    View Order Details
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => handleDownloadInvoice(order)}
                  >
                    Download Invoice PDF
                  </button>
                  {order.paymentStatus !== "PAID" && order.status !== "CANCELLED" && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handlePayNow(order)}
                    >
                      Pay Now (Razorpay / Sandbox)
                    </button>
                  )}
                  {["DELIVERED", "SHIPPED", "CONFIRMED"].includes(order.status) && (
                    <Link to={`/returns?orderId=${order.id}`} className="btn btn-outline">
                      Request Return / Exchange
                    </Link>
                  )}
                  {["PENDING", "APPROVED", "CONFIRMED"].includes(order.status) && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => cancelOrder(order.id)}
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedOrder && (
        <div className="order-modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="order-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={{ fontSize: 22 }}>
                {selectedOrder.orderNumber || `Order #${selectedOrder.id}`}
              </h2>
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: "6px 12px" }}
                onClick={() => setSelectedOrder(null)}
              >
                ✕
              </button>
            </div>
            <div style={{ display: "grid", gap: 6, fontSize: 13.5, color: "var(--text-muted)", marginBottom: 14, padding: 12, borderRadius: 12, background: "#FAF7F2", border: "1px solid #E5DDD0" }}>
              <div>
                <strong>Order Date &amp; Time:</strong>{" "}
                {formatOrderDate(selectedOrder.createdAt || selectedOrder.orderDate)} ·{" "}
                {formatOrderTime(selectedOrder.createdAt || selectedOrder.orderDate)}
              </div>
              <div>
                <strong>Required Delivery Date:</strong> {formatDeliveryDate(selectedOrder.deliveryDate)}
              </div>
              <div>
                <strong>Delivery Address:</strong> {selectedOrder.deliveryAddress || "N/A"}
              </div>
            </div>
            {(selectedOrder.courierName || selectedOrder.trackingNumber || selectedOrder.deliveryDate) && (
              <p style={{ fontSize: 13.5, color: "#102038", marginBottom: 14, padding: 10, borderRadius: 10, background: "#FAF7F2", border: "1px solid #E5DDD0" }}>
                <strong>Delivery Tracking:</strong> {selectedOrder.courierName || "Courier"}
                {selectedOrder.trackingNumber ? ` · Tracking #${selectedOrder.trackingNumber}` : ""}
                {selectedOrder.deliveryDate ? ` · ETA: ${new Date(selectedOrder.deliveryDate).toLocaleDateString("en-IN")}` : ""}
              </p>
            )}
            {selectedOrder.giftCustomizationSnapshot && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: "#FAF7F2",
                  border: "1px solid #C8A45D",
                  marginBottom: 16,
                  fontSize: 13
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <strong style={{ color: "#102038" }}>🎁 Personalized 3D Gift Packaging</strong>
                  {selectedOrder.giftCustomizationSnapshot.shareToken && (
                    <Link
                      to={`/gift-preview/${selectedOrder.giftCustomizationSnapshot.shareToken}`}
                      className="btn btn-primary btn-sm"
                    >
                      Open 3D Gift Preview ↗
                    </Link>
                  )}
                </div>
                <div>
                  Wrap: <strong>{selectedOrder.giftCustomizationSnapshot.wrapStyle}</strong> · Size:{" "}
                  <strong>{selectedOrder.giftCustomizationSnapshot.boxSize}</strong> · Occasion:{" "}
                  <strong>{selectedOrder.giftCustomizationSnapshot.occasion || "Custom"}</strong>
                </div>
                <div>
                  Colors: Box{" "}
                  <span style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: selectedOrder.giftCustomizationSnapshot.boxColor, verticalAlign: "middle", border: "1px solid #cbd5e1" }} />{" "}
                  / Ribbon{" "}
                  <span style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: selectedOrder.giftCustomizationSnapshot.ribbonColor, verticalAlign: "middle", border: "1px solid #cbd5e1" }} />
                </div>
                {selectedOrder.giftCustomizationSnapshot.greetingMessage && (
                  <div style={{ marginTop: 4 }}>
                    Card ({selectedOrder.giftCustomizationSnapshot.recipientName || "Recipient"} ←{" "}
                    {selectedOrder.giftCustomizationSnapshot.senderName || "Sender"}): “
                    {selectedOrder.giftCustomizationSnapshot.greetingMessage}”
                  </div>
                )}
                {selectedOrder.giftCustomizationSnapshot.decorations?.length > 0 && (
                  <div>Decorations: {selectedOrder.giftCustomizationSnapshot.decorations.join(", ")}</div>
                )}
              </div>
            )}
            <div style={{ marginBottom: 18 }}>
              {(selectedOrder.items || []).map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "10px 0",
                    borderBottom: "1px solid var(--border)"
                  }}
                >
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <strong>₹{Number(item.totalPrice || 0).toLocaleString("en-IN")}</strong>
                </div>
              ))}
              {Number(selectedOrder.packagingCharge || 0) > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", color: "var(--indigo)" }}>
                  <span>3D Gift Packaging & Card</span>
                  <strong>₹{Number(selectedOrder.packagingCharge).toLocaleString("en-IN")}</strong>
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19, fontWeight: 800 }}>
              <span>Total Paid / Billed</span>
              <span>₹{Number(selectedOrder.totalAmount || 0).toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
