import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import hamperService from "../services/hamperService";
import orderService from "../services/orderService";
import paymentService from "../services/paymentService";
import quotationService from "../services/quotationService";

export default function BuyerDashboard() {
  const { cartSummary, showToast } = useStore();
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [hampers, setHampers] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    companyName: user?.companyName || "",
    companyAddress: user?.companyAddress || ""
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      authService.getProfile().catch(() => null),
      hamperService.getAllHampers().catch(() => ({ hampers: [] })),
      quotationService.getAllQuotations().catch(() => ({ quotations: [] })),
      orderService.getMyOrders().catch(() => ({ orders: [] })),
      paymentService.getMyPayments().catch(() => ({ payments: [] }))
    ])
      .then(([profRes, hampRes, quotRes, ordRes, payRes]) => {
        if (!active) return;
        const u = profRes?.user || profRes?.data;
        if (u) {
          setUser(u);
          setProfileForm({
            name: u.name || "",
            phone: u.phone || "",
            companyName: u.companyName || "",
            companyAddress: u.companyAddress || ""
          });
        }
        setHampers(hampRes?.hampers || hampRes?.data?.hampers || []);
        setQuotations(quotRes?.quotations || quotRes?.data?.quotations || []);
        setOrders(ordRes?.orders || ordRes?.data?.orders || []);
        setPayments(payRes?.payments || payRes?.data?.payments || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profileForm);
      const updated = res?.user || res?.data;
      if (updated) setUser(updated);
      showToast("Corporate profile updated successfully.", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const totalSpent = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <main className="page-shell">
      <style>{`
        .bd-hero {
          background: linear-gradient(135deg, #102038 0%, #182B49 100%);
          color: #FAF7F2;
          border: 1px solid rgba(200, 164, 93, 0.45);
          border-radius: 22px;
          padding: 32px 36px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 18px;
          margin-bottom: 24px;
          box-shadow: var(--shadow-md);
        }

        .bd-kpis {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 14px;
          margin-bottom: 24px;
        }

        .bd-kpi {
          background: #FFFFFF;
          border: 1px solid #E5DDD0;
          border-radius: 16px;
          padding: 18px;
          box-shadow: var(--shadow-sm);
        }

        .bd-kpi strong {
          display: block;
          font-family: var(--font-display);
          font-size: 26px;
          color: #102038;
          margin-top: 6px;
        }

        .bd-nav-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
          margin-bottom: 28px;
        }

        .bd-nav-card {
          background: #FFFDF9;
          border: 1px solid #E5DDD0;
          border-radius: 16px;
          padding: 18px;
          text-decoration: none;
          transition: transform 0.2s ease, border-color 0.2s ease;
        }

        .bd-nav-card:hover {
          transform: translateY(-3px);
          border-color: #C8A45D;
        }

        .bd-two-col {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 22px;
          align-items: start;
        }

        .bd-field {
          width: 100%;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid #E5DDD0;
          background: #FFFFFF;
          font-size: 13.5px;
          margin-top: 4px;
        }

        @media (max-width: 1100px) {
          .bd-kpis {
            grid-template-columns: repeat(3, 1fr);
          }
          .bd-nav-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 860px) {
          .bd-two-col,
          .bd-kpis,
          .bd-nav-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <section className="bd-hero">
        <div>
          <span
            className="pill-badge"
            style={{
              background: "rgba(255,253,249,0.1)",
              borderColor: "rgba(200,164,93,0.5)",
              color: "#C8A45D",
              marginBottom: 10
            }}
          >
            Corporate Buyer Workspace
          </span>
          <h1 style={{ fontSize: "clamp(26px, 3vw, 34px)", color: "#FAF7F2", marginBottom: 6 }}>
            Welcome, {user?.name || "Buyer Partner"}
          </h1>
          <p style={{ color: "rgba(243,237,226,0.8)", margin: 0, fontSize: 14 }}>
            {user?.companyName || "Corporate Account"} • {user?.email}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/products" className="btn btn-gold">
            Browse Corporate Gifts
          </Link>
          <Link to="/recommendations" className="btn btn-outline">
            AI Recommendations ✦
          </Link>
        </div>
      </section>

      <section className="bd-kpis">
        <div className="bd-kpi">
          <span style={{ fontSize: 12, color: "#6E7480", fontWeight: 700 }}>My Cart</span>
          <strong>{cartSummary.itemCount} units</strong>
        </div>
        <div className="bd-kpi">
          <span style={{ fontSize: 12, color: "#6E7480", fontWeight: 700 }}>Saved Hampers</span>
          <strong>{loading ? "…" : hampers.length}</strong>
        </div>
        <div className="bd-kpi">
          <span style={{ fontSize: 12, color: "#6E7480", fontWeight: 700 }}>My Quotations</span>
          <strong>{loading ? "…" : quotations.length}</strong>
        </div>
        <div className="bd-kpi">
          <span style={{ fontSize: 12, color: "#6E7480", fontWeight: 700 }}>Bulk Orders</span>
          <strong>{loading ? "…" : orders.length}</strong>
        </div>
        <div className="bd-kpi">
          <span style={{ fontSize: 12, color: "#6E7480", fontWeight: 700 }}>Total Order Value</span>
          <strong>₹{totalSpent.toLocaleString("en-IN")}</strong>
        </div>
      </section>

      <section className="bd-nav-grid">
        <Link to="/products" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            🛍️ Product Browsing
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            Auto &amp; manual quantity ordering across approved eco gifts.
          </span>
        </Link>
        <Link to="/recommendations" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            ✦ AI Recommendations
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            Budget, recipient &amp; sustainability-matched product bundles.
          </span>
        </Link>
        <Link to="/cart" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            🛒 My Cart ({cartSummary.itemCount})
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            Review quantities, bulk discounts, 3D gift wrap &amp; checkout.
          </span>
        </Link>
        <Link to="/my-hamper" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            🎁 My Hampers ({hampers.length})
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            Build, save, preview in 3D, or request hamper quotations.
          </span>
        </Link>
        <Link to="/quotations" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            📄 My Quotations ({quotations.length})
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            Download PDFs, approve/reject quotes &amp; place bulk orders.
          </span>
        </Link>
        <Link to="/orders" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            📦 My Orders ({orders.length})
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            Track deliveries, pay pending orders &amp; download tax invoices.
          </span>
        </Link>
        <Link to="/profile" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            💳 Payment History ({payments.length})
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            View Razorpay &amp; transaction receipts and saved addresses.
          </span>
        </Link>
        <Link to="/3d-unboxing" className="bd-nav-card">
          <strong style={{ display: "block", fontSize: 16, color: "#102038", marginBottom: 4 }}>
            ▶ 3D Unboxing Studio
          </strong>
          <span style={{ fontSize: 12.5, color: "#6E7480" }}>
            Customize box colour, silk ribbon &amp; play fullscreen reveal.
          </span>
        </Link>
      </section>

      <div className="bd-two-col">
        <div style={{ display: "grid", gap: 20 }}>
          <section className="surface-card" style={{ padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ fontSize: 20 }}>Recent Bulk Orders</h2>
              <Link to="/orders" style={{ fontSize: 13, fontWeight: 700, color: "#9E7B3B" }}>
                View All →
              </Link>
            </div>
            {orders.length === 0 ? (
              <p style={{ color: "#6E7480", fontSize: 14 }}>No orders placed yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {orders.slice(0, 4).map((o) => (
                  <div
                    key={o.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 14px",
                      borderRadius: 12,
                      background: "#FAF7F2",
                      border: "1px solid #E5DDD0"
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 14 }}>{o.orderNumber}</strong>
                      <div style={{ fontSize: 12, color: "#6E7480" }}>
                        {o.quantity || o.items?.length || 0} unit(s) · Pay: {o.paymentStatus}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <strong>₹{Number(o.totalAmount || 0).toLocaleString("en-IN")}</strong>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#9E7B3B" }}>
                        {o.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="surface-card" style={{ padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ fontSize: 20 }}>Payment History</h2>
              <Link to="/profile" style={{ fontSize: 13, fontWeight: 700, color: "#9E7B3B" }}>
                Full Account Center →
              </Link>
            </div>
            {payments.length === 0 ? (
              <p style={{ color: "#6E7480", fontSize: 14 }}>No payment transactions yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {payments.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 14px",
                      borderRadius: 12,
                      background: "#FAF7F2",
                      border: "1px solid #E5DDD0",
                      fontSize: 13
                    }}
                  >
                    <div>
                      <strong>{p.orderId?.orderNumber || "Order Payment"}</strong>
                      <div style={{ fontSize: 11.5, color: "#6E7480" }}>
                        {p.razorpayPaymentId || p.razorpayOrderId || "Recorded Transaction"}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <strong>₹{Number(p.amount || 0).toLocaleString("en-IN")}</strong>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#165B3F" }}>
                        {p.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="surface-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 6 }}>Profile Management</h2>
          <p style={{ fontSize: 13, color: "#6E7480", marginBottom: 16 }}>
            Keep your corporate contact and billing address up to date.
          </p>
          <form onSubmit={handleProfileSave} style={{ display: "grid", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Full Name</label>
              <input
                className="bd-field"
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Company Name</label>
              <input
                className="bd-field"
                value={profileForm.companyName}
                onChange={(e) => setProfileForm((p) => ({ ...p, companyName: e.target.value }))}
              />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Phone Number</label>
              <input
                className="bd-field"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Company Address</label>
              <textarea
                rows={2}
                className="bd-field"
                value={profileForm.companyAddress}
                onChange={(e) => setProfileForm((p) => ({ ...p, companyAddress: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? "Saving Profile..." : "Save Profile Changes"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
