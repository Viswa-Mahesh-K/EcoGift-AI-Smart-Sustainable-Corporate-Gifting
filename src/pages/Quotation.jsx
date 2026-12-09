import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import orderService from "../services/orderService";
import quotationService from "../services/quotationService";

export default function Quotations() {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState([]);
  const [addresses, setAddresses] = useState({});
  const [orderingId, setOrderingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    quotationService.getAllQuotations()
      .then((res) => {
        const data = res.data;
        setQuotations(Array.isArray(data) ? data : data.quotations || []);
      })
      .catch(() => setError("Unable to load quotations."));
  }, []);

  const downloadPDF = async (id) => {
    try {
      await quotationService.downloadQuotationPDF(id);
    } catch {
      setError("Unable to download quotation.");
    }
  };

  const acceptQuotation = async (id) => {
    setError("");
    try {
      const response = await quotationService.acceptQuotation(id);
      const updated = response?.data || response?.quotation;
      setQuotations((prev) =>
        prev.map((q) => (q.id === id ? { ...q, ...(updated || {}), status: updated?.status || "APPROVED" } : q))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to accept quotation.");
    }
  };

  const placeBulkOrder = async (quotationId) => {
    const deliveryAddress = (addresses[quotationId] || "").trim();
    if (deliveryAddress.length < 5) {
      setError("Enter a valid delivery address (at least 5 characters) before placing an order.");
      return;
    }

    setError("");
    setOrderingId(quotationId);
    try {
      await orderService.placeOrder({ quotationId, deliveryAddress });
      navigate("/my-orders");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to place bulk order.");
    } finally {
      setOrderingId(null);
    }
  };

  return (
    <main style={{ padding: "35px 6%", fontFamily: "Arial", minHeight: "70vh" }}>
      <style>{`
        .quotation { background:#f4f8f3; padding:20px; margin:15px 0; border-radius:10px; }
        .quotation button { padding:10px 14px; margin:5px 8px 5px 0; border:0; border-radius:6px; cursor:pointer; background:#23734a; color:white; }
        .order-box { display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-top:12px; }
        .order-box input { flex:1; min-width:240px; max-width:420px; padding:10px; border:1px solid #d5e1d7; border-radius:6px; }
      `}</style>

      <h2>My Quotations</h2>
      {error && <p style={{ color: "#c0392b" }}>{error}</p>}

      {quotations.map((q) => {
        const isApproved = ["APPROVED", "ACCEPTED"].includes(q.status);
        const canAccept = ["DRAFT", "SENT"].includes(q.status);

        return (
          <div className="quotation" key={q.id}>
            <h3>Quotation {q.quotationNumber || `#${q.id}`}</h3>
            <p>Subtotal: ₹{q.subtotal} | Discount: ₹{q.discount || 0} | GST: ₹{q.taxAmount || 0}</p>
            <p><strong>Grand Total: ₹{q.totalAmount}</strong></p>
            <p>Status: {q.status}</p>

            <button onClick={() => downloadPDF(q.id)}>Download PDF</button>
            {canAccept && (
              <button onClick={() => acceptQuotation(q.id)}>Approve Quotation</button>
            )}

            {isApproved && (
              <div className="order-box">
                <input
                  placeholder="Enter delivery address..."
                  value={addresses[q.id] || ""}
                  onChange={(e) =>
                    setAddresses((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                />
                <button
                  onClick={() => placeBulkOrder(q.id)}
                  disabled={orderingId === q.id}
                >
                  {orderingId === q.id ? "Placing Order..." : "Place Bulk Order"}
                </button>
              </div>
            )}
          </div>
        );
      })}

      {quotations.length === 0 && !error && <p>No quotations available.</p>}
    </main>
  );
}
