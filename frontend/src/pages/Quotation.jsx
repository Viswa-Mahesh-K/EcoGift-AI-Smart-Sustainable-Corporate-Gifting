import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../admin/AdminLayout";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import orderService from "../services/orderService";
import productService from "../services/productService";
import quotationService from "../services/quotationService";

const STATUS_BADGE = {
  DRAFT: { bg: "#f1f5f9", color: "#475569" },
  PENDING: { bg: "#fef3c7", color: "#92400e" },
  SENT: { bg: "#dbeafe", color: "#1d4ed8" },
  APPROVED: { bg: "#d1fae5", color: "#065f46" },
  ACCEPTED: { bg: "#d1fae5", color: "#065f46" },
  REVISION_REQUESTED: { bg: "#fef3c7", color: "#b45309" },
  REJECTED: { bg: "#fee2e2", color: "#b91c1c" },
  EXPIRED: { bg: "#f3f4f6", color: "#6b7280" }
};

const ADMIN_QUOTATION_STATUSES = [
  "DRAFT",
  "PENDING",
  "SENT",
  "APPROVED",
  "REJECTED",
  "REVISION_REQUESTED",
  "EXPIRED"
];

export default function Quotations() {
  const navigate = useNavigate();
  const { cart, showToast } = useStore();
  const user = authService.getCurrentUser();
  const isAdmin = user?.role === "ADMIN";

  const [quotations, setQuotations] = useState([]);
  const [products, setProducts] = useState([]);
  const [addresses, setAddresses] = useState({});
  const [orderingId, setOrderingId] = useState(null);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [selectedProdId, setSelectedProdId] = useState("");
  const [reqQty, setReqQty] = useState(25);
  const [customCharge, setCustomCharge] = useState(0);
  const [customNotes, setCustomNotes] = useState("");
  const [includeDelivery, setIncludeDelivery] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchQuotations = async () => {
    try {
      const res = await quotationService.getAllQuotations(isAdmin);
      const data = res.data;
      setQuotations(Array.isArray(data) ? data : data?.quotations || res.quotations || []);
    } catch {
      setError("Unable to load quotations. Please sign in.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchQuotations();
    if (!isAdmin) {
      productService
        .getAllProducts({ limit: 100 })
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : res.data?.products || res.products || [];
          setProducts(list);
          if (list[0]) setSelectedProdId(list[0].id);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const handleGenerateQuickQuote = async (e) => {
    e.preventDefault();
    setError("");
    const items = cart.length
      ? cart.map((c) => ({ productId: c.id, quantity: c.quantity }))
      : selectedProdId
        ? [{ productId: selectedProdId, quantity: Math.max(1, Number(reqQty) || 1) }]
        : [];

    if (!items.length) {
      setError("Please add items to your cart or choose a product to request a quotation.");
      return;
    }

    setGenerating(true);
    try {
      await quotationService.generateQuotation({
        items,
        customizationCharge: Math.max(0, Number(customCharge) || 0),
        customizationNotes: customNotes.trim(),
        includeDelivery
      });
      showToast("Automated GST quotation generated!", "success");
      setShowRequestForm(false);
      await fetchQuotations();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to generate quotation.");
    } finally {
      setGenerating(false);
    }
  };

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

  const rejectQuotation = async (id) => {
    const reason = window.prompt("Optional reason for rejecting this quotation:", "");
    if (reason === null) return;
    setError("");
    try {
      const response = await quotationService.rejectQuotation(id, reason);
      const updated = response?.data || response?.quotation;
      setQuotations((prev) =>
        prev.map((q) =>
          q.id === id ? { ...q, ...(updated || {}), status: updated?.status || "REJECTED" } : q
        )
      );
      showToast("Quotation rejected.", "info");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reject quotation.");
    }
  };

  const requestQuotationRevision = async (id) => {
    const notes = window.prompt("Describe requested changes (quantity, wrapping, delivery):", "Adjust quantities / delivery charges");
    if (notes === null) return;
    setError("");
    try {
      await quotationService.requestRevision(id, notes);
      showToast("Revision created! Review the updated quotation version.", "success");
      fetchQuotations();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to request quotation revision.");
    }
  };

  const handleAdminStatusChange = async (id, nextStatus) => {
    setError("");
    try {
      const res = await quotationService.updateQuotationStatusAdmin(id, nextStatus);
      const updated = res?.quotation || res?.data;
      setQuotations((prev) =>
        prev.map((q) => (q.id === id ? { ...q, ...(updated || {}), status: nextStatus } : q))
      );
      showToast(`Quotation updated to ${nextStatus}`, "success");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update quotation status.");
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

  const content = (
    <>
      <style>{`
        .qtn-grid {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .qtn-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 20px;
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
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 12px;
          background: var(--lavender-bg);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 14px 16px;
          margin-bottom: 16px;
        }

        .qtn-items-list {
          display: grid;
          gap: 6px;
          margin-bottom: 14px;
          font-size: 13px;
        }

        .qtn-item-row {
          display: flex;
          justify-content: space-between;
          padding: 7px 10px;
          border-radius: 8px;
          background: #FAF7F2;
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
      `}</style>

      {!isAdmin && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14, marginBottom: 24 }}>
          <div>
            <span className="pill-badge" style={{ marginBottom: 8 }}>
              Automated Corporate Pricing
            </span>
            <h1 style={{ fontSize: 32 }}>Corporate Quotations</h1>
          </div>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => setShowRequestForm((v) => !v)}
          >
            {showRequestForm ? "Close Quote Form" : "+ Request New Quotation"}
          </button>
        </div>
      )}

      {showRequestForm && !isAdmin && (
        <form onSubmit={handleGenerateQuickQuote} className="surface-card" style={{ padding: 24, marginBottom: 22, display: "grid", gap: 14 }}>
          <h2 style={{ fontSize: 20 }}>Generate Automated B2B Quotation</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-subtle)" }}>
            {cart.length > 0
              ? `Using ${cart.length} product(s) currently in your cart (bulk tier discounts & 18% GST auto-calculated).`
              : "Select a product and required bulk quantity below, or add multiple products to your cart first."}
          </p>

          {cart.length === 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>Select Product</label>
                <select
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{p.price} ({p.stock} in stock)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>Required Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={reqQty}
                  onChange={(e) => setReqQty(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
                />
              </div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Customization Charge (₹, Optional)</label>
              <input
                type="number"
                min="0"
                value={customCharge}
                onChange={(e) => setCustomCharge(e.target.value)}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Branding / Customization Notes</label>
              <input
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="e.g. Gold foil company logo + custom silk ribbon"
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={includeDelivery}
              onChange={(e) => setIncludeDelivery(e.target.checked)}
            />
            Include standard corporate delivery calculation (Free above ₹2,500)
          </label>

          <div>
            <button type="submit" className="btn btn-primary" disabled={generating}>
              {generating ? "Calculating & Generating..." : "Generate Official Quotation →"}
            </button>
          </div>
        </form>
      )}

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
            Create a hamper, add items to cart, or click &quot;+ Request New Quotation&quot; to generate an official GST quote.
          </p>
        </div>
      ) : (
        <div className="qtn-grid">
          {quotations.map((q) => {
            const isApproved = ["APPROVED", "ACCEPTED"].includes(q.status);
            const canDecide = ["DRAFT", "PENDING", "SENT"].includes(q.status);
            const style = STATUS_BADGE[q.status] || STATUS_BADGE.SENT;

            return (
              <article className="qtn-card" key={q.id}>
                <div className="qtn-top">
                  <div>
                    <h2 style={{ fontSize: 20 }}>
                      {q.quotationNumber || `Quotation #${q.id}`}
                    </h2>
                    <span style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
                      Version {q.version || 1} • Date:{" "}
                      {q.createdAt ? new Date(q.createdAt).toLocaleDateString("en-IN") : "N/A"} • Valid until{" "}
                      {q.validUntil ? new Date(q.validUntil).toLocaleDateString("en-IN") : "N/A"}
                    </span>
                    {isAdmin && q.buyer && (
                      <div style={{ fontSize: 12.5, color: "#102038", marginTop: 4 }}>
                        Buyer: <strong>{q.buyer.name}</strong> ({q.buyer.companyName || q.buyer.email})
                      </div>
                    )}
                  </div>
                  <span
                    className="pill-badge"
                    style={{ background: style.bg, color: style.color }}
                  >
                    {q.status}
                  </span>
                </div>

                {Array.isArray(q.items) && q.items.length > 0 && (
                  <div className="qtn-items-list">
                    {q.items.map((item, idx) => (
                      <div key={idx} className="qtn-item-row">
                        <span>
                          {item.productName} × {item.quantity} (₹{Number(item.unitPrice).toLocaleString("en-IN")}/unit)
                        </span>
                        <strong>₹{Number(item.totalPrice).toLocaleString("en-IN")}</strong>
                      </div>
                    ))}
                  </div>
                )}

                {q.customizationNotes && (
                  <div style={{ fontSize: 12.5, color: "#4B5565", marginBottom: 12 }}>
                    <strong>Customization Notes:</strong> {q.customizationNotes}
                  </div>
                )}

                <div className="qtn-pricing">
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Subtotal</div>
                    <strong>₹{Number(q.subtotal || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  {Number(q.customizationCharge || 0) > 0 && (
                    <div>
                      <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Customization</div>
                      <strong>₹{Number(q.customizationCharge).toLocaleString("en-IN")}</strong>
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Bulk Discount</div>
                    <strong style={{ color: "#165B3F" }}>
                      − ₹{Number(q.discount || 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>GST (18%)</div>
                    <strong>₹{Number(q.taxAmount || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  {Number(q.deliveryCharge || 0) > 0 && (
                    <div>
                      <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Delivery</div>
                      <strong>₹{Number(q.deliveryCharge).toLocaleString("en-IN")}</strong>
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>Grand Total</div>
                    <strong style={{ fontSize: 18, color: "var(--navy)" }}>
                      ₹{Number(q.grandTotal || q.totalAmount || 0).toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => downloadPDF(q.id)}
                  >
                    Download PDF
                  </button>
                  {!isAdmin && canDecide && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => acceptQuotation(q.id)}
                      >
                        Approve Quotation
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => requestQuotationRevision(q.id)}
                      >
                        Request Revision
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => rejectQuotation(q.id)}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {isAdmin && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
                      <label style={{ fontSize: 12.5, fontWeight: 700 }}>Update Status:</label>
                      <select
                        value={q.status}
                        onChange={(e) => handleAdminStatusChange(q.id, e.target.value)}
                        style={{ padding: "8px 10px", borderRadius: 10, border: "1px solid var(--border)" }}
                      >
                        {ADMIN_QUOTATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {!isAdmin && isApproved && (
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
    </>
  );

  if (isAdmin) {
    return (
      <AdminLayout
        title="Manage Quotations"
        subtitle="Review all corporate buyer quotations, download PDFs, and manage approval statuses."
      >
        {content}
      </AdminLayout>
    );
  }

  return <main className="page-shell">{content}</main>;
}
