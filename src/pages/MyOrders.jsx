
import { useEffect, useState } from "react";
import orderService from "../services/orderService";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    orderService.getMyOrders()
      .then((res) => {
        const data = res.data;
        setOrders(Array.isArray(data) ? data : data.orders || []);
      })
      .catch(() => setError("Unable to load your orders."));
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
    } catch {
      setError("Unable to cancel order.");
    }
  };

  return (
    <main style={{ padding: "35px 6%", fontFamily: "Arial", minHeight: "70vh" }}>
      <style>{`
        .order { padding:20px; margin:15px 0; background:#f4f8f3; border-radius:10px; }
        .order h3 { color:#205c3b; }
        .order button { padding:10px 15px; background:#b33b32; color:white; border:0; border-radius:6px; cursor:pointer; }
      `}</style>

      <h2>My Orders</h2>
      {error && <p>{error}</p>}

      {orders.map((order) => (
        <div className="order" key={order.id}>
          <h3>Order #{order.id}</h3>
          <p>Order Date: {order.orderDate || "Not available"}</p>
          <p>Amount: ₹{order.totalAmount}</p>
          <p>Status: {order.status}</p>

          {["PENDING", "APPROVED"].includes(order.status) && (
            <button onClick={() => cancelOrder(order.id)}>Cancel Order</button>
          )}
        </div>
      ))}

      {orders.length === 0 && !error && <p>You have not placed any orders yet.</p>}
    </main>
  );
}
