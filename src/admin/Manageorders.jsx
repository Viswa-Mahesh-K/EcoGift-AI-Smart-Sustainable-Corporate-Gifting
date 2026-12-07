
import React, { useEffect, useState } from "react";
import orderService from "../services/orderService";

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadOrders = async () => {
    try {
      const data = await orderService.getAllOrders();
      setOrders(Array.isArray(data) ? data : data.content || []);
    } catch (err) {
      setError("Unable to load orders. Check your backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (id, status) => {
    setUpdatingId(id);
    setError("");

    try {
      await orderService.updateOrderStatus(id, status);

      setOrders(prev =>
        prev.map(order =>
          order.id === id ? { ...order, status } : order
        )
      );

      setSelectedOrder(prev =>
        prev?.id === id ? { ...prev, status } : prev
      );

    } catch (err) {
      setError("Unable to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const formatPrice = price =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const statusColor = status => {
    const colors = {
      PENDING: "#fff0d6",
      APPROVED: "#e5efff",
      PROCESSING: "#eee7ff",
      SHIPPED: "#e1f0fa",
      DELIVERED: "#e3f4e4",
      CANCELLED: "#ffe6e6"
    };

    return colors[status] || "#eeeeee";
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch =
      String(order.id).toLowerCase().includes(search.toLowerCase()) ||
      String(order.customerName || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "ALL" || order.status === filter;

    return matchesSearch && matchesFilter;
  });

  const statusOptions = [
    "PENDING",
    "APPROVED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED"
  ];

  return (
    <>
      <style>{`
        .manage-orders {
          min-height: 100vh;
          padding: 35px 5%;
          background: #f7f9f5;
          font-family: Inter, Arial, sans-serif;
          color: #234b35;
        }

        .mo-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 28px;
        }

        .mo-header h1 {
          font-size: 28px;
          margin: 0 0 8px;
        }

        .mo-header p {
          font-size: 13px;
          color: #89958b;
          margin: 0;
        }

        .mo-summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 25px;
        }

        .mo-summary-card {
          background: white;
          border: 1px solid #edf0e9;
          border-radius: 13px;
          padding: 19px;
        }

        .mo-summary-card p {
          font-size: 12px;
          color: #8a968c;
          margin: 0 0 9px;
        }

        .mo-summary-card strong {
          font-size: 24px;
        }

        .mo-controls {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .mo-search,
        .mo-filter {
          padding: 13px;
          border: 1px solid #e3eae1;
          border-radius: 9px;
          background: white;
          outline: none;
          font-size: 12px;
        }

        .mo-search {
          width: 300px;
          max-width: 100%;
        }

        .mo-table-wrap {
          background: white;
          border: 1px solid #e8eee6;
          border-radius: 15px;
          overflow-x: auto;
        }

        .mo-table {
          width: 100%;
          min-width: 750px;
          border-collapse: collapse;
        }

        .mo-table th {
          text-align: left;
          padding: 17px;
          background: #f0f5ee;
          color: #66806b;
          font-size: 11px;
          text-transform: uppercase;
        }

        .mo-table td {
          padding: 16px 17px;
          border-bottom: 1px solid #edf0eb;
          font-size: 12px;
        }

        .mo-status {
          padding: 7px 10px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 800;
          white-space: nowrap;
        }

        .mo-view {
          background: #eaf2e8;
          color: #2d6841;
          border: none;
          padding: 9px 13px;
          border-radius: 7px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .mo-error {
          color: #a52f2f;
          background: #ffebeb;
          padding: 12px;
          border-radius: 9px;
          font-size: 13px;
          margin-bottom: 15px;
        }

        .mo-empty {
          text-align: center;
          padding: 35px;
          color: #89958b;
          font-size: 13px;
        }

        .mo-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 2000;
          background: #102b1eb8;
          display: grid;
          place-items: center;
          padding: 20px;
        }

        .mo-modal {
          width: 100%;
          max-width: 480px;
          max-height: 90vh;
          overflow-y: auto;
          background: white;
          padding: 25px;
          border-radius: 17px;
        }

        .mo-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .mo-modal-header h2 {
          font-size: 19px;
          margin: 0;
        }

        .mo-close {
          border: none;
          background: #eff3ed;
          border-radius: 8px;
          padding: 8px 12px;
          cursor: pointer;
        }

        .mo-detail {
          padding: 12px 0;
          border-bottom: 1px solid #edf0eb;
          display: flex;
          justify-content: space-between;
          gap: 15px;
          font-size: 12px;
        }

        .mo-detail span {
          color: #89958b;
        }

        .mo-modal select {
          width: 100%;
          margin-top: 10px;
          padding: 12px;
          border: 1px solid #e3eae1;
          border-radius: 8px;
        }

        @media(max-width: 600px) {
          .manage-orders {
            padding: 25px 4%;
          }

          .mo-summary {
            grid-template-columns: 1fr;
          }

          .mo-search {
            width: 100%;
          }
        }
      `}</style>

      <main className="manage-orders">

        <header className="mo-header">
          <div>
            <h1>Manage Orders 📦</h1>
            <p>Monitor and manage all corporate bulk orders.</p>
          </div>
        </header>

        {error && <div className="mo-error">{error}</div>}

        <section className="mo-summary">
          <div className="mo-summary-card">
            <p>Total Orders</p>
            <strong>{orders.length}</strong>
          </div>

          <div className="mo-summary-card">
            <p>Pending Orders</p>
            <strong>
              {orders.filter(o => o.status === "PENDING").length}
            </strong>
          </div>

          <div className="mo-summary-card">
            <p>Delivered Orders</p>
            <strong>
              {orders.filter(o => o.status === "DELIVERED").length}
            </strong>
          </div>
        </section>

        <section className="mo-controls">
          <input
            className="mo-search"
            placeholder="Search order ID or customer..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            className="mo-filter"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            <option value="ALL">All Orders</option>
            {statusOptions.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </section>

        <section className="mo-table-wrap">

          {loading ? (
            <div className="mo-empty">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="mo-empty">No orders found.</div>
          ) : (
            <table className="mo-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Quantity</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map(order => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>{order.customerName || "Customer"}</td>
                    <td>{order.quantity || "—"}</td>
                    <td>{formatPrice(order.totalAmount)}</td>
                    <td>
                      <span
                        className="mo-status"
                        style={{ background: statusColor(order.status) }}
                      >
                        {order.status || "PENDING"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="mo-view"
                        onClick={() => setSelectedOrder(order)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

        </section>

        {selectedOrder && (
          <div
            className="mo-modal-overlay"
            onClick={() => setSelectedOrder(null)}
          >
            <section
              className="mo-modal"
              onClick={e => e.stopPropagation()}
            >
              <div className="mo-modal-header">
                <h2>Order #{selectedOrder.id}</h2>
                <button
                  className="mo-close"
                  onClick={() => setSelectedOrder(null)}
                >
                  ✕
                </button>
              </div>

              <div className="mo-detail">
                <span>Customer</span>
                <strong>{selectedOrder.customerName || "Customer"}</strong>
              </div>

              <div className="mo-detail">
                <span>Quantity</span>
                <strong>{selectedOrder.quantity || "—"}</strong>
              </div>

              <div className="mo-detail">
                <span>Total Amount</span>
                <strong>{formatPrice(selectedOrder.totalAmount)}</strong>
              </div>

              <div className="mo-detail">
                <span>Current Status</span>
                <strong>{selectedOrder.status}</strong>
              </div>

              <label style={{
                display: "block",
                marginTop: "22px",
                fontSize: "12px",
                fontWeight: 700
              }}>
                Update Order Status
              </label>

              <select
                value={selectedOrder.status || "PENDING"}
                disabled={updatingId === selectedOrder.id}
                onChange={e => updateStatus(selectedOrder.id, e.target.value)}
              >
                {statusOptions.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>

              {updatingId === selectedOrder.id && (
                <p style={{ fontSize: 12 }}>Updating status...</p>
              )}

            </section>
          </div>
        )}

      </main>
    </>
  );
}
