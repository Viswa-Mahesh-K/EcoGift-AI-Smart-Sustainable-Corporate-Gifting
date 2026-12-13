import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import buyerService from "../services/buyerService";
import paymentService from "../services/paymentService";

export default function Profile() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [user, setUser] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [addrForm, setAddrForm] = useState({
    label: "Office",
    fullName: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: true
  });
  const [error, setError] = useState("");

  const loadAddresses = async () => {
    const res = await buyerService.getAddresses();
    setAddresses(res.addresses || []);
  };

  useEffect(() => {
    let active = true;
    authService
      .getProfile()
      .then((res) => {
        if (!active) return;
        setUser(res.data || res.user);
      })
      .catch(() => {
        if (active) setError("Unable to load profile. Please sign in again.");
      });

    Promise.all([
      buyerService.getAddresses().catch(() => ({ addresses: [] })),
      paymentService.getMyPayments().catch(() => ({ payments: [] })),
      buyerService.getNotifications().catch(() => ({ notifications: [] }))
    ]).then(([addrRes, payRes, notifRes]) => {
      if (!active) return;
      setAddresses(addrRes.addresses || []);
      setPayments(payRes.payments || []);
      setNotifications(notifRes.notifications || []);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    authService.logout();
    showToast("Logged out successfully", "info");
    navigate("/login");
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await buyerService.createAddress(addrForm);
      showToast("Delivery address saved!", "success");
      setAddrForm({
        label: "Office",
        fullName: "",
        phone: "",
        street: "",
        city: "",
        state: "",
        pincode: "",
        isDefault: false
      });
      loadAddresses();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save address.", "error");
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await buyerService.deleteAddress(id);
      showToast("Address removed.", "info");
      loadAddresses();
    } catch {
      showToast("Could not remove address.", "error");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await buyerService.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  return (
    <main className="page-shell" style={{ maxWidth: 980 }}>
      <div className="surface-card" style={{ padding: 32 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
            marginBottom: 22
          }}
        >
          <div>
            <span
              className="pill-badge"
              style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}
            >
              Account Center
            </span>
            <h1 style={{ fontSize: 30 }}>My Account</h1>
          </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Link to="/buyer/dashboard" className="btn btn-outline btn-sm">
            ← Buyer Dashboard
          </Link>
          {user && (
            <button type="button" className="btn btn-accent" onClick={handleLogout}>
              Logout
            </button>
          )}
        </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 22 }}>
          {[
            { id: "overview", label: "Profile" },
            { id: "addresses", label: `Addresses (${addresses.length})` },
            { id: "payments", label: `Payments (${payments.length})` },
            {
              id: "notifications",
              label: `Notifications (${notifications.filter((n) => !n.isRead).length})`
            }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`btn btn-sm ${activeTab === tab.id ? "btn-primary" : "btn-outline"}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && <div className="alert-banner alert-error">{error}</div>}
        {!user && !error && <div className="skeleton" style={{ height: 180 }} />}

        {user && activeTab === "overview" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div style={{ padding: 16, borderRadius: 14, background: "var(--cream)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>Full Name</div>
                <strong style={{ fontSize: 17 }}>{user.name}</strong>
              </div>
              <div style={{ padding: 16, borderRadius: 14, background: "var(--cream)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>Email Address</div>
                <strong style={{ fontSize: 17 }}>{user.email}</strong>
              </div>
              <div style={{ padding: 16, borderRadius: 14, background: "var(--cream)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>Company / Business</div>
                <strong style={{ fontSize: 17 }}>{user.businessName || user.companyName || "Not provided"}</strong>
              </div>
              <div style={{ padding: 16, borderRadius: 14, background: "var(--cream)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>Phone &amp; Address</div>
                <strong style={{ fontSize: 14 }}>{user.phone || "No phone"}</strong>
                <div style={{ fontSize: 12.5, color: "var(--text-subtle)", marginTop: 2 }}>{user.companyAddress || "No address saved"}</div>
              </div>
              <div style={{ padding: 16, borderRadius: 14, background: "var(--cream)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>Account Role</div>
                <strong style={{ fontSize: 17 }}>{user.role || "BUYER"}</strong>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
              <Link to="/wishlist" className="btn btn-outline">My Wishlist</Link>
              <Link to="/my-hamper" className="btn btn-outline">My Hampers</Link>
              <Link to="/quotations" className="btn btn-outline">My Quotations</Link>
              <Link to="/orders" className="btn btn-primary">My Orders</Link>
              <Link to="/scheduled-gifts" className="btn btn-outline">Scheduled Gifts</Link>
              <Link to="/memories" className="btn btn-outline">Gift Memory Vault</Link>
              <Link to="/negotiations" className="btn btn-outline">Price Negotiations</Link>
              <Link to="/returns" className="btn btn-outline">Returns & Refunds</Link>
              <Link to="/compatibility" className="btn btn-outline">Compatibility Checker</Link>
              <Link to="/rooms" className="btn btn-outline">Live Shopping Rooms</Link>
              {user.role === "SELLER" && (
                <Link to="/seller/dashboard" className="btn btn-accent">Seller Hub →</Link>
              )}
              {user.role === "ADMIN" && (
                <Link to="/admin/dashboard" className="btn btn-navy">Admin Dashboard →</Link>
              )}
            </div>
          </div>
        )}

        {activeTab === "addresses" && (
          <div style={{ display: "grid", gap: 20 }}>
            <div style={{ display: "grid", gap: 10 }}>
              {addresses.length === 0 ? (
                <p style={{ color: "var(--text-subtle)" }}>No saved delivery addresses yet.</p>
              ) : (
                addresses.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--cream)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12
                    }}
                  >
                    <div>
                      <strong>
                        {a.label} — {a.fullName}
                      </strong>{" "}
                      {a.isDefault && (
                        <span className="pill-badge" style={{ background: "#dcfce7", color: "#166534" }}>
                          Default
                        </span>
                      )}
                      <div style={{ fontSize: 13.5, color: "var(--text-subtle)", marginTop: 4 }}>
                        {a.street}, {a.city}, {a.state} - {a.pincode} · Phone: {a.phone}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleDeleteAddress(a.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddAddress}
              style={{
                padding: 18,
                borderRadius: 14,
                border: "1px solid var(--border)",
                display: "grid",
                gap: 10
              }}
            >
              <h3 style={{ fontSize: 16 }}>Add New Delivery Address</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                <input
                  placeholder="Label (Office / HQ)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm((p) => ({ ...p, label: e.target.value }))}
                  style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                />
                <input
                  placeholder="Recipient Full Name *"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm((p) => ({ ...p, fullName: e.target.value }))}
                  required
                  style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                />
                <input
                  placeholder="Phone *"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
                  required
                  style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                />
                <input
                  placeholder="Street / Building *"
                  value={addrForm.street}
                  onChange={(e) => setAddrForm((p) => ({ ...p, street: e.target.value }))}
                  required
                  style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                />
                <input
                  placeholder="City *"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
                  required
                  style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                />
                <input
                  placeholder="State *"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm((p) => ({ ...p, state: e.target.value }))}
                  required
                  style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                />
                <input
                  placeholder="Pincode *"
                  value={addrForm.pincode}
                  onChange={(e) => setAddrForm((p) => ({ ...p, pincode: e.target.value }))}
                  required
                  style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Address
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "payments" && (
          <div style={{ overflowX: "auto" }}>
            {payments.length === 0 ? (
              <p style={{ color: "var(--text-subtle)" }}>No payment transactions yet.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ padding: 10 }}>Order #</th>
                    <th style={{ padding: 10 }}>Amount</th>
                    <th style={{ padding: 10 }}>Razorpay Payment ID</th>
                    <th style={{ padding: 10 }}>Status</th>
                    <th style={{ padding: 10 }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: 10, fontWeight: 700 }}>{p.orderId?.orderNumber || "Order"}</td>
                      <td style={{ padding: 10 }}>₹{Number(p.amount).toLocaleString("en-IN")}</td>
                      <td style={{ padding: 10 }}>{p.razorpayPaymentId || p.razorpayOrderId || "—"}</td>
                      <td style={{ padding: 10, fontWeight: 700 }}>{p.status}</td>
                      <td style={{ padding: 10 }}>
                        {new Date(p.paidAt || p.createdAt).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === "notifications" && (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
                Mark All Read
              </button>
            </div>
            {notifications.length === 0 ? (
              <p style={{ color: "var(--text-subtle)" }}>No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: n.isRead ? "var(--cream)" : "#eef2ff",
                    border: "1px solid var(--border)"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
                    <strong>{n.title}</strong>
                    <span style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>{n.type}</span>
                  </div>
                  <p style={{ fontSize: 13.5, marginTop: 4 }}>{n.message}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </main>
  );
}
