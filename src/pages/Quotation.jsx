
import { useEffect, useState } from "react";
import quotationService from "../services/quotationService";

export default function Quotations() {
  const [quotations, setQuotations] = useState([]);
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
    try {
      await quotationService.acceptQuotation(id);
      setQuotations((prev) =>
        prev.map((q) => q.id === id ? { ...q, status: "ACCEPTED" } : q)
      );
    } catch {
      setError("Unable to accept quotation.");
    }
  };

  return (
    <main style={{ padding: "35px 6%", fontFamily: "Arial", minHeight: "70vh" }}>
      <style>{`
        .quotation { background:#f4f8f3; padding:20px; margin:15px 0; border-radius:10px; }
        .quotation button { padding:10px 14px; margin:5px; border:0; border-radius:6px; cursor:pointer; background:#23734a; color:white; }
      `}</style>

      <h2>My Quotations</h2>
      {error && <p>{error}</p>}

      {quotations.map((q) => (
        <div className="quotation" key={q.id}>
          <h3>Quotation #{q.id}</h3>
          <p>Amount: ₹{q.totalAmount}</p>
          <p>Status: {q.status}</p>
          <button onClick={() => downloadPDF(q.id)}>Download PDF</button>
          {q.status !== "ACCEPTED" && (
            <button onClick={() => acceptQuotation(q.id)}>Accept</button>
          )}
        </div>
      ))}

      {quotations.length === 0 && !error && <p>No quotations available.</p>}
    </main>
  );
}
