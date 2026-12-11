import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import AdminLayout from "./AdminLayout";

export default function AdminPayments() {
  const { showToast } = useStore();
  const [payments, setPayments] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadPayments = async (status = statusFilter) => {
    try {
      const res = await adminService.getPayments(status);
      setPayments(res.payments || res.content || []);
    } catch {
      showToast("Failed to load payment records.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getPayments(statusFilter)
      .then((res) => {
        if (active) setPayments(res.payments || res.content || []);
      })
      .catch(() => {
        if (active) showToast("Failed to load payment records.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, showToast]);

  const handleRefund = async (paymentId) => {
    if (!window.confirm("Issue Razorpay refund for this transaction?")) return;
    try {
      await adminService.refundPayment(paymentId, { reason: "Admin initiated refund" });
      showToast("Refund processed via Razorpay.", "success");
      loadPayments(statusFilter);
    } catch (err) {
      showToast(err.response?.data?.message || "Refund could not be processed.", "error");
    }
  };

  return (
    <AdminLayout
      title="Payments & Refunds"
      subtitle="Audit Razorpay transaction IDs, signature-verified payments, and refunds."
    >
      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        {["", "PAID", "CREATED", "FAILED", "CANCELLED", "REFUNDED"].map((status) => (
          <button
            key={status || "ALL"}
            type="button"
            className={`btn btn-sm ${statusFilter === status ? "btn-primary" : "btn-outline"}`}
            onClick={() => setStatusFilter(status)}
          >
            {status || "All Transactions"}
          </button>
        ))}
      </div>

      <div className="surface-card" style={{ padding: 22, overflowX: "auto" }}>
        {loading ? (
          <p>Loading payment ledger...</p>
        ) : payments.length === 0 ? (
          <p style={{ color: "var(--text-subtle)" }}>No payment transactions recorded yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                <th style={{ padding: 10 }}>Order #</th>
                <th style={{ padding: 10 }}>Buyer</th>
                <th style={{ padding: 10 }}>Amount</th>
                <th style={{ padding: 10 }}>Razorpay Order / Payment ID</th>
                <th style={{ padding: 10 }}>Status</th>
                <th style={{ padding: 10 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid rgba(167,139,250,0.12)" }}>
                  <td style={{ padding: 10, fontWeight: 700 }}>{p.orderId?.orderNumber || p.orderId}</td>
                  <td style={{ padding: 10 }}>
                    {p.userId?.name || "Buyer"}
                    {p.userId?.email && (
                      <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>{p.userId.email}</div>
                    )}
                  </td>
                  <td style={{ padding: 10, fontWeight: 700 }}>₹{Number(p.amount).toLocaleString("en-IN")}</td>
                  <td style={{ padding: 10, fontSize: 12 }}>
                    <div>Order: {p.razorpayOrderId || "—"}</div>
                    <div>Pay: {p.razorpayPaymentId || "—"}</div>
                  </td>
                  <td style={{ padding: 10, fontWeight: 700 }}>{p.status}</td>
                  <td style={{ padding: 10 }}>
                    {p.status === "PAID" && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: "#dc2626", borderColor: "#fecaca" }}
                        onClick={() => handleRefund(p.id)}
                      >
                        Issue Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
