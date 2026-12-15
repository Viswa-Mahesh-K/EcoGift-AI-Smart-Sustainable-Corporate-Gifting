import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import orderService from "../services/orderService";
import { formatDeliveryDate, formatOrderDate, formatOrderTime } from "../utils/dateFormat";
import AdminLayout from "./AdminLayout";

const STATUS_OPTIONS = [
  "PENDING",
  "APPROVED",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED"
];

export default function ManageOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deliveryForm, setDeliveryForm] = useState({
    deliveryAddress: "",
    courierName: "",
    trackingNumber: "",
    deliveryDate: "",
    deliveryNotes: ""
  });
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;
    orderService
      .getAllOrders()
      .then((data) => {
        if (!active) return;
        setOrders(Array.isArray(data) ? data : data.content || []);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load orders. Check admin authentication.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateStatus = async (id, status) => {
    setUpdatingId(id);
    setError("");
    try {
      await orderService.updateOrderStatus(id, status);
      setOrders((prev) =>
        prev.map((order) => (order.id === id ? { ...order, status } : order))
      );
      setSelectedOrder((prev) => (prev?.id === id ? { ...prev, status } : prev));
      showToast(`Order updated to ${status}`, "success");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setDeliveryForm({
      deliveryAddress: order.deliveryAddress || "",
      courierName: order.courierName || "",
      trackingNumber: order.trackingNumber || "",
      deliveryDate: order.deliveryDate ? String(order.deliveryDate).slice(0, 10) : "",
      deliveryNotes: order.deliveryNotes || ""
    });
  };

  const handleSaveDelivery = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdatingId(selectedOrder.id);
    try {
      const res = await orderService.updateOrderDelivery(selectedOrder.id, deliveryForm);
      const updated = res?.order || res?.data;
      setOrders((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, ...(updated || deliveryForm) } : o))
      );
      setSelectedOrder((prev) => ({ ...prev, ...(updated || deliveryForm) }));
      showToast("Delivery details updated!", "success");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update delivery details.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      String(order.id).toLowerCase().includes(search.toLowerCase()) ||
      String(order.orderNumber || "").toLowerCase().includes(search.toLowerCase()) ||
      String(order.customerName || "").toLowerCase().includes(search.toLowerCase());

    const matchesFilter = filter === "ALL" || order.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <AdminLayout
      title="Manage Orders"
      subtitle="Review bulk corporate orders and progress fulfillment statuses."
    >
      <style>{`
        .mo-controls {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        .mo-input {
          padding: 11px 14px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: #ffffff;
          font-size: 14px;
        }
        .mo-table-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 22px;
          padding: 18px;
          box-shadow: var(--shadow-sm);
          overflow-x: auto;
        }
        .mo-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 680px;
        }
        .mo-table th {
          text-align: left;
          padding: 12px;
          font-size: 11.5px;
          text-transform: uppercase;
          color: var(--text-subtle);
          border-bottom: 1px solid var(--border);
        }
        .mo-table td {
          padding: 13px 12px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 13.5px;
        }
        .mo-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.58);
          backdrop-filter: blur(4px);
          z-index: 2000;
          display: grid;
          place-items: center;
          padding: 20px;
        }
        .mo-modal {
          background: #ffffff;
          border-radius: 24px;
          max-width: 500px;
          width: 100%;
          padding: 28px;
          box-shadow: var(--shadow-lg);
        }
      `}</style>

      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="mo-controls">
        <input
          className="mo-input"
          style={{ flex: 1, minWidth: 240 }}
          placeholder="Search by order number, ID, or customer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="mo-input"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <section className="mo-table-card">
        {loading ? (
          <div className="skeleton" style={{ height: 220 }} />
        ) : filteredOrders.length === 0 ? (
          <p style={{ padding: 24, textAlign: "center", color: "var(--text-subtle)" }}>
            No orders found.
          </p>
        ) : (
          <table className="mo-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Buyer & Company</th>
                <th>Ordered Products</th>
                <th>Order Date & Time</th>
                <th>Required Delivery</th>
                <th>Total Amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td><strong>{order.orderNumber || `#${order.id}`}</strong></td>
                  <td>
                    <div><strong>{order.buyerName || order.customerName || "Corporate Buyer"}</strong></div>
                    {order.companyName && (
                      <div style={{ fontSize: 12, color: "#9E7B3B", fontWeight: 600 }}>{order.companyName}</div>
                    )}
                    {order.buyerEmail && (
                      <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>{order.buyerEmail}</div>
                    )}
                  </td>
                  <td style={{ fontSize: 12.5, maxWidth: 240 }}>
                    {Array.isArray(order.items) && order.items.length > 0 ? (
                      order.items.map((item, idx) => (
                        <div key={`${order.id}-item-${idx}`}>
                          {item.productName} × {item.quantity} (₹{Number(item.unitPrice || item.price || 0).toLocaleString("en-IN")})
                        </div>
                      ))
                    ) : (
                      <span>{order.quantity || "—"} unit(s)</span>
                    )}
                  </td>
                  <td style={{ fontSize: 12.5 }}>
                    <div><strong>{formatOrderDate(order.orderDate || order.createdAt)}</strong></div>
                    <div style={{ color: "var(--text-subtle)" }}>{formatOrderTime(order.orderDate || order.createdAt)}</div>
                  </td>
                  <td style={{ fontSize: 12.5 }}>
                    <strong>{formatDeliveryDate(order.deliveryDate)}</strong>
                  </td>
                  <td><strong>₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</strong></td>
                  <td>
                    <span className="pill-badge" style={{ background: "#F3EDE2", color: "#102038" }}>
                      {order.paymentStatus || "PENDING"}
                    </span>
                  </td>
                  <td>
                    <span className="pill-badge" style={{ background: "#FAF7F2", color: "#9E7B3B", borderColor: "rgba(200,164,93,0.5)" }}>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: "7px 12px", fontSize: 12 }}
                      onClick={() => openOrderModal(order)}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {selectedOrder && (
        <div className="mo-modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="mo-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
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

            <div style={{ display: "grid", gap: 10, fontSize: 14, marginBottom: 20 }}>
              <div><strong>Buyer Name:</strong> {selectedOrder.buyerName || selectedOrder.customerName || "Corporate Buyer"}</div>
              {selectedOrder.companyName && <div><strong>Company Name:</strong> {selectedOrder.companyName}</div>}
              {selectedOrder.buyerEmail && <div><strong>Buyer Email:</strong> {selectedOrder.buyerEmail}</div>}
              <div>
                <strong>Order Date & Time:</strong> {formatOrderDate(selectedOrder.orderDate || selectedOrder.createdAt)} at{" "}
                {formatOrderTime(selectedOrder.orderDate || selectedOrder.createdAt)}
              </div>
              <div><strong>Required Delivery Date:</strong> {formatDeliveryDate(selectedOrder.deliveryDate)}</div>
              <div><strong>Payment Status:</strong> {selectedOrder.paymentStatus || "PENDING"} · <strong>Order Status:</strong> {selectedOrder.status}</div>
              <div><strong>Total Units:</strong> {selectedOrder.quantity || "—"}</div>
              <div><strong>Total Amount:</strong> ₹{Number(selectedOrder.totalAmount || 0).toLocaleString("en-IN")}</div>
              <div><strong>Address:</strong> {selectedOrder.deliveryAddress || "N/A"}</div>
              {Array.isArray(selectedOrder.items) && selectedOrder.items.length > 0 && (
                <div style={{ padding: 12, borderRadius: 10, background: "#FAF7F2", border: "1px solid #E5DDD0" }}>
                  <strong style={{ display: "block", marginBottom: 6 }}>Ordered Products</strong>
                  <div style={{ display: "grid", gap: 4, fontSize: 13 }}>
                    {selectedOrder.items.map((item, idx) => (
                      <div key={`modal-item-${idx}`} style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <span>{item.productName} × {item.quantity} (₹{Number(item.unitPrice || item.price || 0).toLocaleString("en-IN")} each)</span>
                        <strong>₹{Number(item.totalPrice || (Number(item.unitPrice || item.price || 0) * Number(item.quantity || 1))).toLocaleString("en-IN")}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selectedOrder.giftCustomizationSnapshot && (
                <div style={{ padding: 12, borderRadius: 10, background: "#FAF7F2", border: "1px solid #C8A45D", fontSize: 13 }}>
                  <strong style={{ color: "#102038", display: "block", marginBottom: 4 }}>
                    🎁 Support View: Personalized Gift Wrap ({selectedOrder.giftCustomizationSnapshot.wrapStyle} · {selectedOrder.giftCustomizationSnapshot.boxSize})
                  </strong>
                  <div>
                    To: <strong>{selectedOrder.giftCustomizationSnapshot.recipientName || "—"}</strong> · From:{" "}
                    <strong>{selectedOrder.giftCustomizationSnapshot.senderName || "—"}</strong> · Occasion:{" "}
                    {selectedOrder.giftCustomizationSnapshot.occasion || "Custom"}
                  </div>
                  <div>Card: “{selectedOrder.giftCustomizationSnapshot.greetingMessage || "—"}”</div>
                  <div>Packaging Fee: ₹{Number(selectedOrder.packagingCharge || 0).toLocaleString("en-IN")}</div>
                </div>
              )}
            </div>

            <label style={{ fontSize: 13, fontWeight: 700, display: "block", marginBottom: 8 }}>
              Update Fulfillment Status
            </label>
            <select
              className="mo-input"
              style={{ width: "100%", marginBottom: 18 }}
              value={selectedOrder.status}
              disabled={updatingId === selectedOrder.id}
              onChange={(e) => updateStatus(selectedOrder.id, e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <form onSubmit={handleSaveDelivery} style={{ display: "grid", gap: 10, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
              <strong style={{ fontSize: 13 }}>Manage Delivery Details</strong>
              <input
                className="mo-input"
                placeholder="Delivery Address"
                value={deliveryForm.deliveryAddress}
                onChange={(e) => setDeliveryForm((p) => ({ ...p, deliveryAddress: e.target.value }))}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input
                  className="mo-input"
                  placeholder="Courier Partner"
                  value={deliveryForm.courierName}
                  onChange={(e) => setDeliveryForm((p) => ({ ...p, courierName: e.target.value }))}
                />
                <input
                  className="mo-input"
                  placeholder="Tracking Number"
                  value={deliveryForm.trackingNumber}
                  onChange={(e) => setDeliveryForm((p) => ({ ...p, trackingNumber: e.target.value }))}
                />
              </div>
              <input
                type="date"
                className="mo-input"
                value={deliveryForm.deliveryDate}
                onChange={(e) => setDeliveryForm((p) => ({ ...p, deliveryDate: e.target.value }))}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={updatingId === selectedOrder.id}>
                  Save Delivery Info
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => orderService.downloadInvoicePDF(selectedOrder.id, selectedOrder.orderNumber || "invoice")}
                >
                  Download Invoice PDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
