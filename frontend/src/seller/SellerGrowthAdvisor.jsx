import { useEffect, useState } from "react";
import sellerService from "../services/sellerService";
import SellerLayout from "./SellerLayout";

export default function SellerGrowthAdvisor() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    sellerService
      .getGrowthAdvisor()
      .then((res) => {
        if (active) setReport(res.data || res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SellerLayout
      title="AI Seller Growth Advisor"
      subtitle="Data-grounded sales trends, slow-moving stock alerts, and revenue opportunities."
    >
      {loading ? (
        <div className="surface-card" style={{ padding: 24 }}>Analyzing live store performance...</div>
      ) : !report ? (
        <div className="surface-card" style={{ padding: 24 }}>Unable to load growth report.</div>
      ) : (
        <div style={{ display: "grid", gap: 20 }}>
          <div className="surface-card" style={{ padding: 22, background: "linear-gradient(135deg, #0B3829, #064B35)", border: "1px solid rgba(201,154,69,0.4)", color: "#FFF8F1" }}>
            <span className="pill-badge" style={{ background: "rgba(255,248,241,0.12)", borderColor: "rgba(201,154,69,0.5)", color: "#C99A45", marginBottom: 8 }}>
              Engine: {report.source}
            </span>
            <p style={{ fontSize: 16, lineHeight: 1.6 }}>{report.executiveInsight}</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
            <div className="surface-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Active Products</div>
              <strong style={{ fontSize: 28 }}>{report.summary?.totalProducts || 0}</strong>
            </div>
            <div className="surface-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Seller Orders</div>
              <strong style={{ fontSize: 28 }}>{report.summary?.totalOrders || 0}</strong>
            </div>
            <div className="surface-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Gross Sales</div>
              <strong style={{ fontSize: 28 }}>₹{Number(report.summary?.totalGrossSales || 0).toLocaleString("en-IN")}</strong>
            </div>
            <div className="surface-card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Net Earnings</div>
              <strong style={{ fontSize: 28 }}>₹{Number(report.summary?.totalNetEarnings || 0).toLocaleString("en-IN")}</strong>
            </div>
          </div>

          <div className="surface-card" style={{ padding: 22 }}>
            <h2 style={{ fontSize: 19, marginBottom: 12 }}>Actionable Growth Suggestions</h2>
            <ul style={{ paddingLeft: 20, display: "grid", gap: 8, fontSize: 14 }}>
              {(report.suggestions || []).map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18 }}>
            <div className="surface-card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 17, marginBottom: 10 }}>Best-Selling Products</h3>
              {report.bestSellingProducts?.length ? (
                report.bestSellingProducts.map((p) => (
                  <div key={p.productId} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                    <span>{p.name}</span>
                    <strong>{p.unitsSold} sold (₹{p.revenue})</strong>
                  </div>
                ))
              ) : (
                <p style={{ color: "var(--text-subtle)", fontSize: 13.5 }}>No completed unit sales recorded yet.</p>
              )}
            </div>

            <div className="surface-card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 17, marginBottom: 10 }}>Slow-Moving & Low-Stock Alerts</h3>
              {report.slowMovingProducts?.map((p) => (
                <div key={p.productId} style={{ fontSize: 13, padding: "6px 0", color: "#92400e" }}>
                  Slow-moving: <strong>{p.name}</strong> ({p.availableStock} unsold units)
                </div>
              ))}
              {report.lowStockWarnings?.map((p) => (
                <div key={`low-${p.productId}`} style={{ fontSize: 13, padding: "6px 0", color: "#dc2626" }}>
                  Low stock: <strong>{p.name}</strong> ({p.availableStock} remaining)
                </div>
              ))}
              {!report.slowMovingProducts?.length && !report.lowStockWarnings?.length && (
                <p style={{ color: "var(--text-subtle)", fontSize: 13.5 }}>Inventory velocity and reorder levels look healthy.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </SellerLayout>
  );
}
