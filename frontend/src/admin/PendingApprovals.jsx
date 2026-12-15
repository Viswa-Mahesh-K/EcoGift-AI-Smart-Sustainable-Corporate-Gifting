import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import { resolveProductImage } from "../utils/productVisuals";
import AdminLayout from "./AdminLayout";

export default function PendingApprovals() {
  const { showToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get("section")?.toUpperCase() === "SELLERS" ? "SELLERS" : "PRODUCTS";
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [tab, setTab] = useState("PENDING");
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(true);

  const loadProducts = async (status = tab) => {
    try {
      const [prodRes, sellRes] = await Promise.all([
        adminService.getProducts({ approvalStatus: status }),
        adminService.getSellerApplications(status)
      ]);
      setProducts(prodRes.products || prodRes.content || []);
      setSellers(sellRes.sellers || []);
    } catch {
      showToast("Failed to load approvals queue.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      adminService.getProducts({ approvalStatus: tab }),
      adminService.getSellerApplications(tab)
    ])
      .then(([prodRes, sellRes]) => {
        if (!active) return;
        setProducts(prodRes.products || prodRes.content || []);
        setSellers(sellRes.sellers || []);
      })
      .catch(() => {
        if (active) showToast("Failed to load approvals queue.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, showToast]);

  const handleApproveSeller = async (id) => {
    try {
      await adminService.approveSeller(id);
      showToast("Seller registration approved!", "success");
      loadProducts(tab);
    } catch (err) {
      showToast(err.response?.data?.message || "Seller approval failed.", "error");
    }
  };

  const handleRejectSeller = async (id) => {
    const reason = window.prompt("Enter seller rejection reason:", "Please verify GSTIN and business details.");
    if (reason === null) return;
    try {
      await adminService.rejectSeller(id, reason);
      showToast("Seller application rejected.", "info");
      loadProducts(tab);
    } catch (err) {
      showToast(err.response?.data?.message || "Seller rejection failed.", "error");
    }
  };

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
      title="Seller & Product Approvals"
      subtitle="Approve new seller applications and review product submissions before storefront launch."
    >
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <button
          type="button"
          className={`btn btn-sm ${section === "PRODUCTS" ? "btn-accent" : "btn-outline"}`}
          onClick={() => setSearchParams({ section: "PRODUCTS" }, { replace: true })}
        >
          Products ({products.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${section === "SELLERS" ? "btn-accent" : "btn-outline"}`}
          onClick={() => setSearchParams({ section: "SELLERS" }, { replace: true })}
        >
          Seller Registrations ({sellers.length})
        </button>
      </div>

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

      {section === "SELLERS" ? (
        loading ? (
          <div className="surface-card" style={{ padding: 24 }}>Loading seller applications...</div>
        ) : sellers.length === 0 ? (
          <div className="surface-card" style={{ padding: 36, textAlign: "center" }}>
            <h3>No {tab.toLowerCase()} seller applications</h3>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12, marginBottom: 20 }}>
            {sellers.map((s) => (
              <div key={s.id} className="surface-card" style={{ padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <div>
                  <strong style={{ fontSize: 17 }}>{s.businessName || s.name}</strong>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>
                    Owner: {s.name} · {s.email} · GSTIN: {s.gstin || "N/A"} · Status: {s.sellerStatus || "PENDING"}
                  </div>
                  {s.sellerRejectionReason && (
                    <div style={{ fontSize: 12.5, color: "#991b1b", marginTop: 4 }}>
                      Reason: {s.sellerRejectionReason}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {s.sellerStatus !== "APPROVED" && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleApproveSeller(s.id)}>
                      Approve Seller ✓
                    </button>
                  )}
                  {s.sellerStatus !== "REJECTED" && (
                    <button type="button" className="btn btn-outline btn-sm" style={{ color: "#dc2626" }} onClick={() => handleRejectSeller(s.id)}>
                      Reject ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : null}

      {section === "PRODUCTS" && (loading ? (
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
                    <span className="pill-badge">
                      {p.category}
                    </span>
                    <span className="pill-badge" style={{ background: "#FAF7F2", color: "#102038", borderColor: "rgba(200,164,93,0.45)" }}>
                      Craft {p.sustainabilityScore}/100
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, color: "var(--text-subtle)", marginTop: 4 }}>
                    Seller: <strong>{p.sellerName || "GoldenGifts Atelier"}</strong> · Price: ₹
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
      ))}
    </AdminLayout>
  );
}
