
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import orderService from "../services/orderService";
import productService from "../services/productService";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    customers: 0,
    products: 0,
    quotations: 0,
    orders: 0,
    revenue: 0
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await API.get("/admin/dashboard");
        const dashboard = response.data?.data || response.data;

        setStats({
          customers: dashboard.totalCustomers ?? 0,
          products: dashboard.totalProducts ?? 0,
          quotations: dashboard.totalQuotations ?? 0,
          orders: dashboard.totalOrders ?? 0,
          revenue: dashboard.revenue ?? 0
        });

        setRecentOrders(Array.isArray(dashboard.recentOrders) ? dashboard.recentOrders : []);
      } catch (dashboardError) {
        try {
          const [products, orders] = await Promise.all([
            productService.getAllProducts(),
            orderService.getAllOrders()
          ]);

          const productList = Array.isArray(products)
            ? products
            : products.content || [];

          const orderList = Array.isArray(orders)
            ? orders
            : orders.content || [];

          const revenue = orderList
            .filter(order => order.status === "DELIVERED")
            .reduce((total, order) => total + Number(order.totalAmount || 0), 0);

          setStats({
            customers: new Set(orderList.map(order => order.customerId)).size,
            products: productList.length,
            quotations: 0,
            orders: orderList.length,
            revenue
          });

          setRecentOrders(orderList.slice(0, 5));
        } catch (error) {
          console.error("Dashboard loading failed:", dashboardError, error);
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const cards = [
    { title: "Total Customers", value: stats.customers, icon: "👥", color: "#e7f0e8" },
    { title: "Total Products", value: stats.products, icon: "🌿", color: "#eaf3ed" },
    { title: "Quotations", value: stats.quotations, icon: "📄", color: "#f5efe2" },
    { title: "Total Orders", value: stats.orders, icon: "📦", color: "#e9edf6" }
  ];

  const formatPrice = value =>
    `₹${Number(value).toLocaleString("en-IN")}`;

  const statusColor = status => {
    const colors = {
      PENDING: "#fff1d9",
      APPROVED: "#e4efff",
      PROCESSING: "#f0eaff",
      DELIVERED: "#e2f4e6",
      CANCELLED: "#ffe7e7"
    };

    return colors[status] || "#eeeeee";
  };

  return (
    <>
      <style>{`
        .admin-dashboard {
          min-height: 100vh;
          padding: 35px 5%;
          background: #f7f9f5;
          font-family: Inter, Arial, sans-serif;
          color: #234b35;
        }

        .admin-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 32px;
        }

        .admin-heading h1 {
          font-size: 29px;
          margin: 0 0 8px;
          letter-spacing: -1px;
        }

        .admin-heading p {
          color: #849187;
          font-size: 13px;
          margin: 0;
        }

        .admin-profile {
          background: white;
          padding: 10px 17px;
          border-radius: 12px;
          border: 1px solid #e8eee7;
          font-weight: 700;
          font-size: 13px;
        }

        .admin-welcome {
          background: linear-gradient(115deg, #1c5738, #34774d);
          color: white;
          padding: 30px;
          border-radius: 19px;
          margin-bottom: 30px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .admin-welcome h2 {
          font-size: 23px;
          margin: 0 0 10px;
        }

        .admin-welcome p {
          color: #d3e7d5;
          font-size: 13px;
          margin: 0;
        }

        .admin-welcome-icon {
          font-size: 55px;
        }

        .admin-section-title {
          font-size: 19px;
          margin-bottom: 18px;
        }

        .admin-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 17px;
          margin-bottom: 30px;
        }

        .admin-stat-card {
          background: white;
          border: 1px solid #edf0e9;
          border-radius: 15px;
          padding: 21px;
          transition: 0.25s;
        }

        .admin-stat-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 25px #214d3510;
        }

        .admin-stat-icon {
          width: 43px;
          height: 43px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          font-size: 22px;
          margin-bottom: 16px;
        }

        .admin-stat-card p {
          font-size: 12px;
          color: #8b988e;
          margin: 0 0 8px;
        }

        .admin-stat-card h3 {
          font-size: 27px;
          margin: 0;
          color: #234b35;
        }

        .admin-revenue {
          background: white;
          border: 1px solid #edf0e9;
          border-radius: 16px;
          padding: 23px;
          margin-bottom: 30px;
        }

        .admin-revenue h3 {
          font-size: 14px;
          color: #87938a;
          margin: 0 0 10px;
        }

        .admin-revenue strong {
          font-size: 29px;
        }

        .admin-content-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .admin-panel {
          background: white;
          border: 1px solid #edf0e9;
          border-radius: 16px;
          padding: 22px;
          min-width: 0;
        }

        .admin-panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
        }

        .admin-panel-header h3 {
          font-size: 16px;
          margin: 0;
        }

        .admin-panel-header a {
          color: #428356;
          font-size: 12px;
          text-decoration: none;
          font-weight: 700;
        }

        .admin-quick-link {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 13px 0;
          border-bottom: 1px solid #f0f2ee;
          text-decoration: none;
          color: #31533d;
          font-size: 13px;
          font-weight: 700;
        }

        .admin-quick-link:last-child {
          border-bottom: none;
        }

        .admin-quick-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          background: #edf4ed;
          border-radius: 11px;
          font-size: 18px;
        }

        .admin-order {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 13px 0;
          border-bottom: 1px solid #f0f2ee;
          font-size: 12px;
        }

        .admin-order strong {
          display: block;
          margin-bottom: 5px;
        }

        .admin-status {
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 10px;
          white-space: nowrap;
          font-weight: 700;
        }

        .admin-empty {
          color: #8b988e;
          font-size: 13px;
          text-align: center;
          padding: 25px 0;
        }

        @media(max-width: 900px) {
          .admin-stat-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .admin-content-grid {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width: 480px) {
          .admin-dashboard {
            padding: 25px 4%;
          }

          .admin-welcome {
            padding: 23px;
          }

          .admin-welcome h2 {
            font-size: 19px;
          }

          .admin-stat-card {
            padding: 15px;
          }

          .admin-stat-card h3 {
            font-size: 23px;
          }
        }
      `}</style>

      <main className="admin-dashboard">

        <div className="admin-top">
          <div className="admin-heading">
            <h1>Admin Dashboard</h1>
            <p>Manage your sustainable gifting business.</p>
          </div>

          <div className="admin-profile">
            👤 Administrator
          </div>
        </div>

        <section className="admin-welcome">
          <div>
            <h2>Welcome to EcoGifts 🌿</h2>
            <p>Here's an overview of your corporate gifting platform.</p>
          </div>
          <div className="admin-welcome-icon">🎁</div>
        </section>

        <h2 className="admin-section-title">Business Overview</h2>

        <section className="admin-stat-grid">
          {cards.map((card, index) => (
            <div className="admin-stat-card" key={index}>
              <div
                className="admin-stat-icon"
                style={{ background: card.color }}
              >
                {card.icon}
              </div>
              <p>{card.title}</p>
              <h3>{loading ? "..." : card.value.toLocaleString("en-IN")}</h3>
            </div>
          ))}
        </section>

        <section className="admin-revenue">
          <h3>Total Revenue from Delivered Orders</h3>
          <strong>
            {loading ? "Loading..." : formatPrice(stats.revenue)}
          </strong>
        </section>

        <section className="admin-content-grid">

          <div className="admin-panel">
            <div className="admin-panel-header">
              <h3>Quick Management</h3>
            </div>

            <Link to="/admin/products" className="admin-quick-link">
              <span className="admin-quick-icon">🌿</span>
              Manage Products →
            </Link>

            <Link to="/admin/orders" className="admin-quick-link">
              <span className="admin-quick-icon">📦</span>
              Manage Orders →
            </Link>

            <Link to="/admin/quotations" className="admin-quick-link">
              <span className="admin-quick-icon">📄</span>
              Manage Quotations →
            </Link>
          </div>

          <div className="admin-panel">
            <div className="admin-panel-header">
              <h3>Recent Orders</h3>
              <Link to="/admin/orders">View all</Link>
            </div>

            {loading ? (
              <p className="admin-empty">Loading orders...</p>
            ) : recentOrders.length === 0 ? (
              <p className="admin-empty">No orders available yet.</p>
            ) : (
              recentOrders.map((order, index) => (
                <div className="admin-order" key={order.id || index}>
                  <div>
                    <strong>Order #{order.id}</strong>
                    <span>{formatPrice(order.totalAmount || 0)}</span>
                  </div>

                  <span
                    className="admin-status"
                    style={{
                      background: statusColor(order.status)
                    }}
                  >
                    {order.status || "PENDING"}
                  </span>
                </div>
              ))
            )}
          </div>

        </section>

      </main>
    </>
  );
}
