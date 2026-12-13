import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import sellerService from "../services/sellerService";
import SellerLayout from "./SellerLayout";

export default function SellerDashboard() {
  const [data, setData] = useState({
    totalProducts: 0,
    pendingProducts: 0,
    approvedProducts: 0,
    rejectedProducts: 0,
    totalOrders: 0,
    totalGrossSales: 0,
    totalNetEarnings: 0,
    pendingBalance: 0,
    requestedBalance: 0,
    paidBalance: 0,
    recentOrders: [],
    recentPayouts: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    sellerService
      .getDashboard()
      .then((res) => {
        if (!active) return;
        const payload = res?.data || res;
        setData((prev) => ({ ...prev, ...payload }));
      })
      .catch((err) => {
        console.error("Failed to load seller dashboard:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const kpis = [
    {
      label: "Active Listings",
      value: data.totalProducts,
      sub: `${data.approvedProducts} approved · ${data.pendingProducts} pending`,
      accent: "linear-gradient(135deg, #2563eb, #4f46e5)"
    },
    {
      label: "Rejected Products",
      value: data.rejectedProducts,
      sub: "Needs revision & resubmit",
      accent: "linear-gradient(135deg, #dc2626, #f97316)"
    },
    {
      label: "Seller Orders",
      value: data.totalOrders,
      sub: `Gross Sales ₹${Number(data.totalGrossSales || 0).toLocaleString("en-IN")}`,
      accent: "linear-gradient(135deg, #7c3aed, #a855f7)"
    },
    {
      label: "Net Earnings",
      value: `₹${Number(data.totalNetEarnings || 0).toLocaleString("en-IN")}`,
      sub: `Pending ₹${Number(data.pendingBalance || 0).toLocaleString("en-IN")}`,
      accent: "linear-gradient(135deg, #059669, #10b981)"
    }
  ];

  return (
    <SellerLayout
      title="Seller Hub"
      subtitle="Track product approvals, bulk orders, commissions, and payout status."
      actions={
        <Link to="/seller/products" className="btn btn-accent">
          + Submit New Product
        </Link>
      }
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 28 }}>
          Loading seller analytics...
        </div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
              marginBottom: 24
            }}
          >
            {kpis.map((card) => (
              <div
                key={card.label}
                style={{
                  background: card.accent,
                  color: "#ffffff",
                  borderRadius: 20,
                  padding: "20px 22px",
                  boxShadow: "var(--shadow-md)"
                }}
              >
                <div style={{ fontSize: 12.5, opacity: 0.9, fontWeight: 600 }}>{card.label}</div>
                <div style={{ fontSize: 30, fontWeight: 800, margin: "6px 0 4px" }}>{card.value}</div>
                <div style={{ fontSize: 12, opacity: 0.85 }}>{card.sub}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: 20
            }}
          >
            <div className="surface-card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <h2 style={{ fontSize: 19 }}>Recent Orders</h2>
                <Link to="/seller/orders" style={{ fontSize: 13, fontWeight: 700, color: "var(--electric-blue)" }}>
                  View all →
                </Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <p style={{ color: "var(--text-subtle)", fontSize: 14 }}>No seller orders yet.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {data.recentOrders.map((order) => (
                    <div
                      key={order.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        borderRadius: 12,
                        background: "var(--cream)"
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 14 }}>{order.orderNumber}</strong>
                        <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>
                          {order.items?.length || 0} item(s) · {order.paymentStatus}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ fontSize: 14 }}>
                          ₹{Number(order.sellerSubtotal || order.totalAmount || 0).toLocaleString("en-IN")}
                        </strong>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--purple)" }}>
                          {order.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="surface-card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <h2 style={{ fontSize: 19 }}>Payout Balance</h2>
                <Link to="/seller/earnings" style={{ fontSize: 13, fontWeight: 700, color: "var(--orange-deep)" }}>
                  Manage payouts →
                </Link>
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", borderRadius: 12, background: "#fef3c7" }}>
                  <span>Available to Request</span>
                  <strong>₹{Number(data.pendingBalance || 0).toLocaleString("en-IN")}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", borderRadius: 12, background: "#e0e7ff" }}>
                  <span>Requested (Pending Admin)</span>
                  <strong>₹{Number(data.requestedBalance || 0).toLocaleString("en-IN")}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", borderRadius: 12, background: "#dcfce7" }}>
                  <span>Completed Payouts</span>
                  <strong>₹{Number(data.paidBalance || 0).toLocaleString("en-IN")}</strong>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </SellerLayout>
  );
}
