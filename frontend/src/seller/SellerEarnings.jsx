import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import sellerService from "../services/sellerService";
import SellerLayout from "./SellerLayout";

export default function SellerEarnings() {
  const { showToast } = useStore();
  const [summary, setSummary] = useState({
    totalGrossSales: 0,
    totalCommission: 0,
    totalNetEarnings: 0,
    pendingBalance: 0,
    requestedBalance: 0,
    paidBalance: 0
  });
  const [earnings, setEarnings] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [paymentMode, setPaymentMode] = useState("BANK_TRANSFER");
  const [requesting, setRequesting] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [earnRes, payoutRes] = await Promise.all([
        sellerService.getEarnings(),
        sellerService.getPayouts()
      ]);
      if (earnRes.summary) setSummary(earnRes.summary);
      setEarnings(earnRes.earnings || []);
      setPayouts(payoutRes.payouts || []);
    } catch {
      showToast("Failed to load seller earnings.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([sellerService.getEarnings(), sellerService.getPayouts()])
      .then(([earnRes, payoutRes]) => {
        if (!active) return;
        if (earnRes.summary) setSummary(earnRes.summary);
        setEarnings(earnRes.earnings || []);
        setPayouts(payoutRes.payouts || []);
      })
      .catch(() => {
        if (active) showToast("Failed to load seller earnings.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleRequestPayout = async () => {
    setRequesting(true);
    try {
      await sellerService.requestPayout({ paymentMode });
      showToast("Payout request submitted to Admin!", "success");
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to request payout.", "error");
    } finally {
      setRequesting(false);
    }
  };

  return (
    <SellerLayout
      title="Earnings & Payouts"
      subtitle="Transparent commission breakdown and admin-verified manual payouts."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 14,
          marginBottom: 24
        }}
      >
        {[
          { label: "Gross Sales", val: summary.totalGrossSales, bg: "#eef2ff", color: "#312e81" },
          { label: "Platform Commission", val: summary.totalCommission, bg: "#fef2f2", color: "#991b1b" },
          { label: "Net Earnings", val: summary.totalNetEarnings, bg: "#ecfdf5", color: "#065f46" },
          { label: "Available to Request", val: summary.pendingBalance, bg: "#fef3c7", color: "#92400e" },
          { label: "Completed Payouts", val: summary.paidBalance, bg: "#dcfce7", color: "#166534" }
        ].map((card) => (
          <div
            key={card.label}
            className="surface-card"
            style={{ padding: 18, background: card.bg, color: card.color }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>{card.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6 }}>
              ₹{Number(card.val || 0).toLocaleString("en-IN")}
            </div>
          </div>
        ))}
      </div>

      <div
        className="surface-card"
        style={{
          padding: 20,
          marginBottom: 24,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 14
        }}
      >
        <div>
          <strong style={{ fontSize: 17 }}>Request Manual Payout</strong>
          <p style={{ fontSize: 13.5, color: "var(--text-subtle)", marginTop: 4 }}>
            Eligible Pending Balance: ₹{Number(summary.pendingBalance || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <select
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
          >
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="NEFT">NEFT</option>
            <option value="IMPS">IMPS</option>
            <option value="UPI">UPI</option>
          </select>
          <button
            type="button"
            className="btn btn-accent"
            disabled={requesting || Number(summary.pendingBalance) <= 0}
            onClick={handleRequestPayout}
          >
            {requesting ? "Submitting..." : "Request Payout"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Loading financial records...</div>
      ) : (
        <div style={{ display: "grid", gap: 22 }}>
          <div className="surface-card" style={{ padding: 22, overflowX: "auto" }}>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>Payout History</h2>
            {payouts.length === 0 ? (
              <p style={{ color: "var(--text-subtle)" }}>No payout requests yet.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ padding: 10 }}>Payout #</th>
                    <th style={{ padding: 10 }}>Amount</th>
                    <th style={{ padding: 10 }}>Mode</th>
                    <th style={{ padding: 10 }}>Status</th>
                    <th style={{ padding: 10 }}>Transfer Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: 10, fontWeight: 700 }}>{p.payoutNumber}</td>
                      <td style={{ padding: 10 }}>₹{Number(p.amount).toLocaleString("en-IN")}</td>
                      <td style={{ padding: 10 }}>{p.paymentMode}</td>
                      <td style={{ padding: 10, fontWeight: 700 }}>{p.status}</td>
                      <td style={{ padding: 10 }}>{p.transferReference || "Pending Admin Transfer"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="surface-card" style={{ padding: 22, overflowX: "auto" }}>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>Order Item Earnings Ledger</h2>
            {earnings.length === 0 ? (
              <p style={{ color: "var(--text-subtle)" }}>No paid order earnings recorded yet.</p>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ padding: 10 }}>Product</th>
                    <th style={{ padding: 10 }}>Qty</th>
                    <th style={{ padding: 10 }}>Gross</th>
                    <th style={{ padding: 10 }}>Commission</th>
                    <th style={{ padding: 10 }}>Net Earning</th>
                    <th style={{ padding: 10 }}>Payout Status</th>
                  </tr>
                </thead>
                <tbody>
                  {earnings.map((row) => (
                    <tr key={row.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: 10, fontWeight: 600 }}>{row.productName}</td>
                      <td style={{ padding: 10 }}>{row.quantity}</td>
                      <td style={{ padding: 10 }}>₹{Number(row.grossAmount).toLocaleString("en-IN")}</td>
                      <td style={{ padding: 10, color: "#dc2626" }}>
                        -₹{Number(row.commissionAmount).toLocaleString("en-IN")} ({Math.round(row.commissionRate * 100)}%)
                      </td>
                      <td style={{ padding: 10, fontWeight: 700, color: "#059669" }}>
                        ₹{Number(row.netEarning).toLocaleString("en-IN")}
                      </td>
                      <td style={{ padding: 10 }}>{row.payoutStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </SellerLayout>
  );
}
