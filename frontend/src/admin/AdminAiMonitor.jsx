import { useEffect, useState } from "react";
import adminService from "../services/adminService";
import AdminLayout from "./AdminLayout";

export default function AdminAiMonitor() {
  const [data, setData] = useState({
    geminiConfigured: false,
    model: "",
    totalRecommendations: 0,
    providerCounts: {},
    logs: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminService
      .getAiActivity()
      .then((res) => {
        if (active) setData(res.data || res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminLayout title="AI Monitoring & Telemetry" subtitle="Live Gemini API usage, fallback invocations, and recent AI queries.">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 22 }}>
        <div className="surface-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Gemini Status</div>
          <strong style={{ fontSize: 22, color: data.geminiConfigured ? "#059669" : "#d97706" }}>
            {data.geminiConfigured ? "Configured" : "Fallback Mode"}
          </strong>
          <div style={{ fontSize: 12, marginTop: 4 }}>{data.model}</div>
        </div>
        <div className="surface-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Total Logged AI Queries</div>
          <strong style={{ fontSize: 28 }}>{data.totalRecommendations}</strong>
        </div>
        <div className="surface-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Engine Split (Recent 25)</div>
          <strong style={{ fontSize: 16 }}>
            Gemini: {data.providerCounts?.GEMINI || 0} · Fallback: {data.providerCounts?.FALLBACK || 0}
          </strong>
        </div>
      </div>

      <div className="surface-card" style={{ padding: 22, overflowX: "auto" }}>
        <h2 style={{ fontSize: 19, marginBottom: 14 }}>Recent AI Interactions</h2>
        {loading ? (
          <p>Loading telemetry...</p>
        ) : data.logs?.length === 0 ? (
          <p style={{ color: "var(--text-subtle)" }}>No AI recommendation logs yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                <th style={{ padding: 10 }}>Query / Mode</th>
                <th style={{ padding: 10 }}>User</th>
                <th style={{ padding: 10 }}>Source</th>
                <th style={{ padding: 10 }}>Matches</th>
                <th style={{ padding: 10 }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {data.logs.map((log) => (
                <tr key={log.id} style={{ borderBottom: "1px solid rgba(167,139,250,0.12)" }}>
                  <td style={{ padding: 10, fontWeight: 600 }}>{log.query || log.occasion || "Catalog Search"}</td>
                  <td style={{ padding: 10 }}>{log.userId?.email || "Guest"}</td>
                  <td style={{ padding: 10 }}>{log.source}</td>
                  <td style={{ padding: 10 }}>{log.recommendedProducts?.length || 0}</td>
                  <td style={{ padding: 10 }}>{new Date(log.createdAt).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
