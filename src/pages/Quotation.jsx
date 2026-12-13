import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import orderService from "../services/orderService";
import quotationService from "../services/quotationService";

const STATUS_BADGE = {
  DRAFT: { bg: "#f1f5f9", color: "#475569" },
  SENT: { bg: "#dbeafe", color: "#1d4ed8" },
  APPROVED: { bg: "#d1fae5", color: "#065f46" },
  ACCEPTED: { bg: "#d1fae5", color: "#065f46" },
  REVISION_REQUESTED: { bg: "#fef3c7", color: "#b45309" },
  REJECTED: { bg: "#fee2e2", color: "#b91c1c" },
  EXPIRED: { bg: "#f3f4f6", color: "#6b7280" }
};

export default function Quotations() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const [quotations, setQuotations] = useState([]);
  const [addresses, setAddresses] = useState({});
  const [orderingId, setOrderingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    quotationService
      .getAllQuotations()
      .then((res) => {
        const data = res.data;
        setQuotations(Array.isArray(data) ? data : data?.quotations || res.quotations || []);
      })
      .catch(() => setError("Unable to load quotations. Please sign in."))
      .finally(() => setLoading(false));
  }, []);

  const downloadPDF = async (id) => {
    try {
      await quotationService.downloadQuotationPDF(id);
      showToast("Quotation PDF downloaded", "success");
    } catch {
      setError("Unable to download quotation PDF.");
    }
  };

  const acceptQuotation = async (id) => {
    setError("");
    try {
      const response = await quotationService.acceptQuotation(id);
      const updated = response?.data || response?.quotation;
      setQuotations((prev) =>
        prev.map((q) =>
          q.id === id ? { ...q, ...(updated || {}), status: updated?.status || "APPROVED" } : q
        )
      );
      showToast("Quotation approved! You can now place your bulk order.", "success");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to approve quotation.");
    }
  };

  const placeBulkOrder = async (quotationId) => {
    const deliveryAddress = (addresses[quotationId] || "").trim();
    if (deliveryAddress.length < 5) {
      setError("Enter a delivery address (at least 5 characters) before placing an order.");
      return;
    }

    setError("");
    setOrderingId(quotationId);
    try {
      await orderService.placeOrder({ quotationId, deliveryAddress });
      showToast("Bulk order placed and stock reserved!", "success");
      navigate("/my-orders");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to place bulk order.");
    } finally {
      setOrderingId(null);
    }
  };

  return (
    <main className="page-shell">
      <style>{`
        .qtn-grid {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .qtn-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 22px;
          padding: 24px;
          box-shadow: var(--shadow-sm);
        }

        .qtn-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 14px;
        }

        .qtn-pricing {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          background: var(--lavender-bg);
          border-radius: 14px;
          padding: 14px 16px;
          margin-bottom: 16px;
        }

        .qtn-order-bar {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          align-items: center;
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid var(--border);
        }

        .qtn-order-bar input {
          flex: 1;
          min-width: 240px;
          padding: 12px 14px;
          border-radius: 11px;
          border: 1.5px solid var(--border);
          background: var(--cream);
        }

        @media (max-width: 720px) {
          .qtn-pricing {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>

      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Formal Corporate Pricing
        </span>
        <h1 style={{ fontSize: 32 }}>My Quotations</h1>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <div className="skeleton" style={{ height: 240 }} />
      ) : quotations.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 22,
            padding: 54,
            textAlign: "center",
            border: "1px dashed var(--border)"
          }}
        >
          <h3>No quotations available yet</h3>
          <p style={{ color: "var(--text-subtle)", marginTop: 8 }}>
            Create a hamper or add items to your cart to generate an official GST quotation.
          </p>
        </div>
      ) : (
        <div className="qtn-grid">
          {quotations.map((q) => {
            const isApproved = ["APPROVED", "ACCEPTED"].includes(q.status);
            const canAccept = ["DRAFT", "SENT"].includes(q.status);
            const style = STATUS_BADGE[q.status] || STATUS_BADGE.SENT;

            return (
              <article className="qtn-card" key={q.id}>
                <div className="qtn-top">
                  <div>
                    <h2 style={{ fontSize: 20 }}>
                      {q.quotationNumber || `Quotation #${q.id}`}
                    </h2>
                    <span style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
                      Version {q.version || 1} • Valid until{" "}
                      {q.validUntil ? new Date(q.validUntil).toLocaleDateString("en-IN") : "N/A"}
                    </span>
                  </div>
                  <span
                    className="pill-badge"
                    style={{ background: style.bg, color: style.color }}
                  >
                    {q.status}
                  </span>
                </div>

                <div className="qtn-pricing">
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Subtotal</div>
                    <strong>₹{Number(q.subtotal || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Bulk Discount</div>
                    <strong style={{ color: "#059669" }}>
                      − ₹{Number(q.discount || 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>GST (18%)</div>
                    <strong>₹{Number(q.taxAmount || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Grand Total</div>
                    <strong style={{ fontSize: 18, color: "var(--navy)" }}>
                      ₹{Number(q.totalAmount || 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => downloadPDF(q.id)}
                  >
                    Download PDF
                  </button>
                  {canAccept && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => acceptQuotation(q.id)}
                    >
                      Approve Quotation
                    </button>
                  )}
                </div>

                {isApproved && (
                  <div className="qtn-order-bar">
                    <input
                      placeholder="Enter corporate delivery address..."
                      value={addresses[q.id] || ""}
                      onChange={(e) =>
                        setAddresses((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-accent"
                      onClick={() => placeBulkOrder(q.id)}
                      disabled={orderingId === q.id}
                    >
                      {orderingId === q.id ? "Placing Order..." : "Place Bulk Order →"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
