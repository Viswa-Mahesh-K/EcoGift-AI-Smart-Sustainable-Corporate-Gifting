import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import orderService from "../services/orderService";
import productService from "../services/productService";
import { formatDeliveryDate, formatOrderDate, formatOrderTime } from "../utils/dateFormat";
import AdminLayout from "./AdminLayout";

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState({
    totalUsers: 0,
    totalBuyers: 0,
    totalSellers: 0,
    totalCustomers: 0,
    totalProducts: 0,
    pendingProducts: 0,
    approvedProducts: 0,
    rejectedProducts: 0,
    totalQuotations: 0,
    pendingQuotations: 0,
    totalOrders: 0,
    pendingOrders: 0,
    revenue: 0,
    activeOrderValue: 0,
    platformCommission: 0,
    pendingPayouts: 0,
    commissionRate: 0.1,
    lowStockCount: 0,
    lowStockProducts: [],
    recentOrders: [],
    salesAnalytics: {
      ordersByStatus: [],
      topSellingProducts: []
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await API.get("/admin/dashboard");
        const data = res.data?.data || res.data;
        setDashboard((prev) => ({ ...prev, ...data }));
      } catch {
        try {
          const [products, orders] = await Promise.all([
            productService.getAllProducts(),
            orderService.getAllOrders()
          ]);
          const productList = Array.isArray(products) ? products : products.content || [];
          const orderList = Array.isArray(orders) ? orders : orders.content || [];
          const revenue = orderList
            .filter((o) => o.status === "DELIVERED")
            .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

          setDashboard((prev) => ({
            ...prev,
            totalCustomers: new Set(orderList.map((o) => o.customerId)).size,
            totalProducts: productList.length,
            totalOrders: orderList.length,
            revenue,
            recentOrders: orderList.slice(0, 5)
          }));
        } catch (err) {
          console.error("Dashboard load failed:", err);
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const kpis = [
    {
      label: "Total Users",
      value: dashboard.totalUsers || dashboard.totalCustomers,
      sub: `${dashboard.totalBuyers || dashboard.totalCustomers} buyers · ${dashboard.totalSellers || 0} sellers`,
      accent: "#102038"
    },
    {
      label: "Catalog Products",
      value: dashboard.totalProducts,
      sub: `${dashboard.approvedProducts || 0} live · ${dashboard.pendingProducts || 0} pending · ${dashboard.rejectedProducts || 0} rejected`,
      accent: "#182B49"
    },
    {
      label: "Total Orders",
      value: dashboard.totalOrders,
      sub: `${dashboard.pendingOrders || 0} pending fulfillment`,
      accent: "#C8A45D"
    },
    {
      label: "Platform Commission",
      value: `₹${Number(dashboard.platformCommission || 0).toLocaleString("en-IN")}`,
      sub: `Rate: ${Math.round((dashboard.commissionRate ?? 0.1) * 100)}% · Pending payout ₹${Number(dashboard.pendingPayouts || 0).toLocaleString("en-IN")}`,
      accent: "linear-gradient(90deg, #102038, #9E7B3B)"
    }
  ];

  const statusRows = dashboard.salesAnalytics?.ordersByStatus || [];
  const maxStatusCount = Math.max(1, ...statusRows.map((s) => s.orderCount || 0));
  const topProducts = dashboard.salesAnalytics?.topSellingProducts || [];
  const maxUnits = Math.max(1, ...topProducts.map((p) => p.unitsSold || 0));

  return (
    <AdminLayout
      title="Executive Analytics"
      subtitle="Live MongoDB sales, orders, seller approvals, and low-stock intelligence."
      actions={
        <Link to="/admin/approvals?section=PRODUCTS" className="btn btn-gold">
          Review Product Approvals →
        </Link>
      }
    >
      <style>{`
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 22px;
        }

        .kpi-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 20px;
          box-shadow: var(--shadow-sm);
          position: relative;
          overflow: hidden;
        }

        .kpi-bar {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
        }

        .revenue-hero {
          background: linear-gradient(135deg, #102038 0%, #182B49 100%);
          border: 1px solid rgba(200, 164, 93, 0.45);
          color: #FAF7F2;
          border-radius: 22px;
          padding: 26px 30px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 24px;
          box-shadow: var(--shadow-md);
        }

        .charts-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 24px;
        }

        .chart-panel {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 22px;
          box-shadow: var(--shadow-sm);
        }

        .bar-row {
          margin-bottom: 14px;
        }

        .bar-track {
          height: 10px;
          border-radius: 999px;
          background: #F3EDE2;
          overflow: hidden;
          margin-top: 6px;
        }

        .bar-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #102038, #C8A45D);
          transition: width 0.6s ease;
        }

        .admin-table-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 22px;
          box-shadow: var(--shadow-sm);
          overflow-x: auto;
        }

        .clean-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 560px;
        }

        .clean-table th {
          text-align: left;
          font-size: 11.5px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-subtle);
          padding: 12px;
          border-bottom: 1px solid var(--border);
        }

        .clean-table td {
          padding: 13px 12px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 13.5px;
        }

        @media (max-width: 1050px) {
          .kpi-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .charts-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="kpi-grid">
        {kpis.map((kpi) => (
          <div className="kpi-card" key={kpi.label}>
            <div className="kpi-bar" style={{ background: kpi.accent }} />
            <div style={{ fontSize: 12.5, color: "var(--text-subtle)", fontWeight: 700 }}>
              {kpi.label}
            </div>
            <strong
              style={{
                display: "block",
                fontSize: 28,
                fontFamily: "var(--font-display)",
                marginTop: 8,
                color: "var(--navy)"
              }}
            >
              {loading ? "…" : typeof kpi.value === "string" ? kpi.value : Number(kpi.value || 0).toLocaleString("en-IN")}
            </strong>
            {kpi.sub && (
              <div style={{ fontSize: 12, color: "var(--text-subtle)", marginTop: 4 }}>{kpi.sub}</div>
            )}
          </div>
        ))}
      </div>

      <section className="revenue-hero">
        <div>
          <span style={{ fontSize: 12.5, color: "#cbd5e1", fontWeight: 700 }}>
            DELIVERED REVENUE
          </span>
          <div style={{ fontSize: 36, fontWeight: 800, fontFamily: "var(--font-display)", marginTop: 4 }}>
            ₹{Number(dashboard.revenue || 0).toLocaleString("en-IN")}
          </div>
          <div style={{ fontSize: 13, color: "#bae6fd", marginTop: 4 }}>
            Active Pipeline Value: ₹
            {Number(dashboard.activeOrderValue || 0).toLocaleString("en-IN")}
          </div>
        </div>

        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 12, color: "#cbd5e1" }}>Pending Product Reviews</div>
            <strong style={{ fontSize: 24 }}>{dashboard.pendingProducts || 0}</strong>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#cbd5e1" }}>Pending Orders</div>
            <strong style={{ fontSize: 24 }}>{dashboard.pendingOrders || 0}</strong>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#E6C785" }}>Low-Stock Alerts</div>
            <strong style={{ fontSize: 24, color: "#C8A45D" }}>
              {dashboard.lowStockCount || 0}
            </strong>
          </div>
        </div>
      </section>

      <section id="analytics" className="charts-grid">
        <div className="chart-panel">
          <h3 style={{ fontSize: 18, marginBottom: 16 }}>Orders by Fulfillment Status</h3>
          {statusRows.length === 0 ? (
            <p style={{ color: "var(--text-subtle)", fontSize: 13.5 }}>
              Order analytics will populate once corporate orders are placed.
            </p>
          ) : (
            statusRows.map((row) => (
              <div className="bar-row" key={row.status}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <strong>{row.status}</strong>
                  <span>
                    {row.orderCount} order(s) • ₹{Number(row.totalAmount).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.round((row.orderCount / maxStatusCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="chart-panel">
          <h3 style={{ fontSize: 18, marginBottom: 16 }}>Top-Selling Sustainable Products</h3>
          {topProducts.length === 0 ? (
            <p style={{ color: "var(--text-subtle)", fontSize: 13.5 }}>
              Product velocity metrics will appear after orders are placed.
            </p>
          ) : (
            topProducts.map((item) => (
              <div className="bar-row" key={item.productId}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <strong>{item.productName}</strong>
                  <span>
                    {item.unitsSold} units • ₹{Number(item.revenue).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.round((item.unitsSold / maxUnits) * 100)}%`,
                      background: "linear-gradient(90deg, #102038, #C8A45D)"
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="admin-table-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ fontSize: 18 }}>Recent Corporate Orders</h3>
          <Link to="/admin/orders" style={{ color: "var(--electric-blue)", fontWeight: 700, fontSize: 13 }}>
            Manage All Orders →
          </Link>
        </div>

        {dashboard.recentOrders?.length === 0 ? (
          <p style={{ color: "var(--text-subtle)", fontSize: 14 }}>No orders placed yet.</p>
        ) : (
          <table className="clean-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Buyer / Company</th>
                <th>Placed Date & Time</th>
                <th>Delivery Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.recentOrders.map((order) => (
                <tr key={order.id}>
                  <td><strong>{order.orderNumber || `#${order.id}`}</strong></td>
                  <td>
                    <div><strong>{order.buyerName || order.customerName || "Corporate Buyer"}</strong></div>
                    {order.companyName && (
                      <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>{order.companyName}</div>
                    )}
                  </td>
                  <td style={{ fontSize: 12.5 }}>
                    <div>{formatOrderDate(order.orderDate || order.createdAt)}</div>
                    <div style={{ color: "var(--text-subtle)" }}>{formatOrderTime(order.orderDate || order.createdAt)}</div>
                  </td>
                  <td style={{ fontSize: 12.5 }}>{formatDeliveryDate(order.deliveryDate)}</td>
                  <td><strong>₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}</strong></td>
                  <td>
                    <span className="pill-badge" style={{ background: "#FAF7F2", color: "#102038", border: "1px solid rgba(200,164,93,0.45)" }}>
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </AdminLayout>
  );
}
