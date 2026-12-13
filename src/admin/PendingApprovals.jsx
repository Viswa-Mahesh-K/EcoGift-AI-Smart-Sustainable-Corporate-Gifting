import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import { resolveProductImage } from "../utils/productVisuals";
import AdminLayout from "./AdminLayout";

export default function PendingApprovals() {
  const { showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState("PENDING");
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(true);

  const loadProducts = async (status = tab) => {
    try {
      const res = await adminService.getProducts({ approvalStatus: status });
      setProducts(res.products || res.content || []);
    } catch {
      showToast("Failed to load seller submissions.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getProducts({ approvalStatus: tab })
      .then((res) => {
        if (active) setProducts(res.products || res.content || []);
      })
      .catch(() => {
        if (active) showToast("Failed to load seller submissions.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, showToast]);

  const handleApprove = async (id) => {
    try {
      await adminService.approveProduct(id);
      showToast("Product approved and published to Buyer storefront!", "success");
      loadProducts(tab);
    } catch (err) {
      showToast(err.response?.data?.message || "Approval failed.", "error");
    }
  };

  const handleRejectSubmit = async (id) => {
    if (!rejectionReason.trim()) {
      showToast("Please enter a clear rejection reason.", "warning");
      return;
    }
    try {
      await adminService.rejectProduct(id, rejectionReason.trim());
      showToast("Product rejected with feedback sent to seller.", "info");
      setRejectingId(null);
      setRejectionReason("");
      loadProducts(tab);
    } catch (err) {
      showToast(err.response?.data?.message || "Rejection failed.", "error");
    }
  };

  return (
    <AdminLayout
      title="Seller Product Approvals"
      subtitle="Review vendor submissions before publishing to the live buyer catalog."
    >
      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {["PENDING", "REJECTED", "APPROVED"].map((status) => (
          <button
            key={status}
            type="button"
            className={`btn btn-sm ${tab === status ? "btn-primary" : "btn-outline"}`}
            onClick={() => setTab(status)}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading review queue...</div>
      ) : products.length === 0 ? (
        <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
          <h3>No {tab.toLowerCase()} products right now</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 6 }}>
            Seller-submitted items requiring verification appear here automatically.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {products.map((p) => (
            <div key={p.id} className="surface-card" style={{ padding: 20 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "96px 1fr auto",
                  gap: 18,
                  alignItems: "center"
                }}
              >
                <img
                  src={resolveProductImage(p)}
                  alt={p.name}
                  style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 14 }}
                />

                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 18 }}>{p.name}</strong>
                    <span className="pill-badge" style={{ background: "#ede9fe", color: "#5b21b6" }}>
                      {p.category}
                    </span>
                    <span className="pill-badge" style={{ background: "#ecfdf5", color: "#065f46" }}>
                      Eco {p.sustainabilityScore}/100
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, color: "var(--text-subtle)", marginTop: 4 }}>
                    Seller: <strong>{p.sellerName || "EcoGifts Official"}</strong> · Price: ₹
                    {Number(p.price).toLocaleString("en-IN")} · Stock: {p.availableStock ?? p.stock ?? 0}
                  </div>
                  <p style={{ fontSize: 13.5, marginTop: 6 }}>{p.description || "No description provided."}</p>
                  {p.rejectionReason && (
                    <div style={{ marginTop: 8, color: "#991b1b", fontSize: 13 }}>
                      <strong>Rejection Reason:</strong> {p.rejectionReason}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {p.approvalStatus !== "APPROVED" && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleApprove(p.id)}
                    >
                      Approve ✓
                    </button>
                  )}
                  {p.approvalStatus !== "REJECTED" && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ color: "#dc2626", borderColor: "#fecaca" }}
                      onClick={() => {
                        setRejectingId(rejectingId === p.id ? null : p.id);
                        setRejectionReason("");
                      }}
                    >
                      Reject ✕
                    </button>
                  )}
                </div>
              </div>

              {rejectingId === p.id && (
                <div
                  style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: 12,
                    background: "#fef2f2",
                    display: "flex",
                    gap: 10,
                    alignItems: "center",
                    flexWrap: "wrap"
                  }}
                >
                  <input
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter reason for rejection (shown to seller)..."
                    style={{
                      flex: 1,
                      minWidth: 240,
                      padding: 10,
                      borderRadius: 10,
                      border: "1px solid #fecaca"
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    onClick={() => handleRejectSubmit(p.id)}
                  >
                    Confirm Rejection
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
