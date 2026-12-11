import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import AdminLayout from "./AdminLayout";

export default function AdminPayouts() {
  const { showToast } = useStore();
  const [commissionPct, setCommissionPct] = useState("10");
  const [sellerSummaries, setSellerSummaries] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payingId, setPayingId] = useState(null);
  const [transferRef, setTransferRef] = useState("");
  const [paymentMode, setPaymentMode] = useState("BANK_TRANSFER");
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [settingsRes, earningsRes, payoutsRes] = await Promise.all([
        adminService.getSettings(),
        adminService.getSellerEarnings(),
        adminService.getPayouts()
      ]);
      const rate = settingsRes.settings?.commissionRate ?? 0.1;
      setCommissionPct(String(Math.round(rate * 100)));
      setSellerSummaries(earningsRes.sellerSummaries || []);
      setPayouts(payoutsRes.payouts || []);
    } catch {
      showToast("Failed to load earnings & payouts.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      adminService.getSettings(),
      adminService.getSellerEarnings(),
      adminService.getPayouts()
    ])
      .then(([settingsRes, earningsRes, payoutsRes]) => {
        if (!active) return;
        const rate = settingsRes.settings?.commissionRate ?? 0.1;
        setCommissionPct(String(Math.round(rate * 100)));
        setSellerSummaries(earningsRes.sellerSummaries || []);
        setPayouts(payoutsRes.payouts || []);
      })
      .catch(() => {
        if (active) showToast("Failed to load earnings & payouts.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleSaveCommission = async (e) => {
    e.preventDefault();
    const rateDecimal = Math.max(0, Math.min(50, Number(commissionPct))) / 100;
    try {
      await adminService.updateSettings({ commissionRate: rateDecimal });
      showToast(`Platform commission updated to ${Math.round(rateDecimal * 100)}%`, "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update settings.", "error");
    }
  };

  const handleMarkPaid = async (payoutId) => {
    if (!transferRef.trim()) {
      showToast("Enter the actual bank UTR / UPI transfer reference first.", "warning");
      return;
    }
    try {
      await adminService.markPayoutPaid(payoutId, {
        transferReference: transferRef.trim(),
        paymentMode
      });
      showToast("Payout marked PAID with recorded transfer reference.", "success");
      setPayingId(null);
      setTransferRef("");
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to complete payout.", "error");
    }
  };

  const handleReject = async (payoutId) => {
    const notes = window.prompt("Reason for rejecting payout request:", "Bank details incomplete");
    if (notes === null) return;
    try {
      await adminService.rejectPayout(payoutId, notes);
      showToast("Payout rejected; earnings restored to seller pending balance.", "info");
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || "Could not reject payout.", "error");
    }
  };

  const handleDirectPayout = async (sellerId) => {
    const ref = window.prompt("Enter bank UTR / transfer reference after sending manual payment:");
    if (!ref || !ref.trim()) return;
    try {
      await adminService.createDirectManualPayout({
        sellerId,
        transferReference: ref.trim(),
        paymentMode: "BANK_TRANSFER"
      });
      showToast("Manual payout recorded as PAID.", "success");
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to record manual payout.", "error");
    }
  };

  return (
    <AdminLayout
      title="Commission, Seller Earnings & Manual Payouts"
      subtitle="Configure platform commission and record manual bank/UPI transfer references for seller payouts."
    >
      <form
        onSubmit={handleSaveCommission}
        className="surface-card"
        style={{
          padding: 20,
          marginBottom: 22,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 14
        }}
      >
        <div>
          <strong style={{ fontSize: 17 }}>Platform Commission Rate (%)</strong>
          <p style={{ fontSize: 13.5, color: "var(--text-subtle)", marginTop: 4 }}>
            Applied automatically on paid orders when crediting net seller earnings (e.g., 10% = ₹100 fee on ₹1,000 order).
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input
            type="number"
            min="0"
            max="50"
            step="0.5"
            value={commissionPct}
            onChange={(e) => setCommissionPct(e.target.value)}
            style={{ width: 90, padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Save Rate
          </button>
        </div>
      </form>

      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading financial data...</div>
      ) : (
        <div style={{ display: "grid", gap: 22 }}>
          <div className="surface-card" style={{ padding: 22, overflowX: "auto" }}>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>Seller Payout Requests</h2>
            {payouts.length === 0 ? (
              <p style={{ color: "var(--text-subtle)" }}>No seller payout requests yet.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ padding: 10 }}>Payout #</th>
                    <th style={{ padding: 10 }}>Seller</th>
                    <th style={{ padding: 10 }}>Amount</th>
                    <th style={{ padding: 10 }}>Status</th>
                    <th style={{ padding: 10 }}>Transfer Ref</th>
                    <th style={{ padding: 10 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid rgba(167,139,250,0.12)" }}>
                      <td style={{ padding: 10, fontWeight: 700 }}>{p.payoutNumber}</td>
                      <td style={{ padding: 10 }}>
                        {p.sellerId?.businessName || p.sellerId?.name || "Seller"}
                        {p.sellerId?.payoutDetails?.upiId && (
                          <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>
                            UPI: {p.sellerId.payoutDetails.upiId}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: 10, fontWeight: 700 }}>₹{Number(p.amount).toLocaleString("en-IN")}</td>
                      <td style={{ padding: 10, fontWeight: 700 }}>{p.status}</td>
                      <td style={{ padding: 10 }}>{p.transferReference || "—"}</td>
                      <td style={{ padding: 10 }}>
                        {p.status === "REQUESTED" && (
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setPayingId(payingId === p.id ? null : p.id);
                                setTransferRef("");
                              }}
                            >
                              Record Transfer
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleReject(p.id)}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                        {payingId === p.id && (
                          <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <input
                              value={transferRef}
                              onChange={(e) => setTransferRef(e.target.value)}
                              placeholder="UTR / NEFT Reference *"
                              style={{ padding: 7, borderRadius: 8, border: "1px solid var(--border)" }}
                            />
                            <select
                              value={paymentMode}
                              onChange={(e) => setPaymentMode(e.target.value)}
                              style={{ padding: 7, borderRadius: 8, border: "1px solid var(--border)" }}
                            >
                              <option value="BANK_TRANSFER">Bank Transfer</option>
                              <option value="NEFT">NEFT</option>
                              <option value="IMPS">IMPS</option>
                              <option value="UPI">UPI</option>
                            </select>
                            <button
                              type="button"
                              className="btn btn-accent btn-sm"
                              onClick={() => handleMarkPaid(p.id)}
                            >
                              Mark Paid
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="surface-card" style={{ padding: 22, overflowX: "auto" }}>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>Seller Earnings Balances</h2>
            {sellerSummaries.length === 0 ? (
              <p style={{ color: "var(--text-subtle)" }}>No seller accounts found.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ padding: 10 }}>Seller</th>
                    <th style={{ padding: 10 }}>Gross Sales</th>
                    <th style={{ padding: 10 }}>Commission Earned</th>
                    <th style={{ padding: 10 }}>Pending Balance</th>
                    <th style={{ padding: 10 }}>Paid Total</th>
                    <th style={{ padding: 10 }}>Manual Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {sellerSummaries.map((s) => (
                    <tr key={s.sellerId} style={{ borderBottom: "1px solid rgba(167,139,250,0.12)" }}>
                      <td style={{ padding: 10 }}>
                        <strong>{s.sellerName}</strong>
                        <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>{s.sellerEmail}</div>
                      </td>
                      <td style={{ padding: 10 }}>₹{Number(s.grossSales).toLocaleString("en-IN")}</td>
                      <td style={{ padding: 10, color: "var(--electric-blue)", fontWeight: 700 }}>
                        ₹{Number(s.platformCommission).toLocaleString("en-IN")}
                      </td>
                      <td style={{ padding: 10, fontWeight: 700, color: "#92400e" }}>
                        ₹{Number(s.pendingBalance).toLocaleString("en-IN")}
                      </td>
                      <td style={{ padding: 10, color: "#059669", fontWeight: 700 }}>
                        ₹{Number(s.paidBalance).toLocaleString("en-IN")}
                      </td>
                      <td style={{ padding: 10 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={Number(s.pendingBalance) <= 0}
                          onClick={() => handleDirectPayout(s.sellerId)}
                        >
                          Pay Pending
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
