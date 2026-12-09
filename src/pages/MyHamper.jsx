import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import hamperService from "../services/hamperService";
import quotationService from "../services/quotationService";

export default function MyHamper() {
  const navigate = useNavigate();
  const [hampers, setHampers] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [generatingId, setGeneratingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    hamperService.getAllHampers()
      .then((res) => {
        const data = res.data;
        setHampers(Array.isArray(data) ? data : data.hampers || []);
      })
      .catch(() => setError("Unable to load your hampers."));
  }, []);

  const handleGenerateQuotation = async (hamperId) => {
    setError("");
    setGeneratingId(hamperId);
    const hamperCount = Math.max(1, Number(quantities[hamperId]) || 1);

    try {
      await quotationService.generateQuotation({ hamperId, hamperCount });
      navigate("/quotations");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to generate quotation.");
    } finally {
      setGeneratingId(null);
    }
  };

  return (
    <main style={{ padding: "35px 6%", fontFamily: "Arial", minHeight: "70vh" }}>
      <style>{`
        .hamper-item { padding:20px; margin:15px 0; background:#f4f8f3; border-radius:10px; }
        .hamper-item h3 { color:#205c3b; }
        .hamper-actions { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:12px; }
        .hamper-actions input { width:80px; padding:8px; border:1px solid #d5e1d7; border-radius:6px; }
        .hamper-actions button { padding:10px 15px; background:#23734a; color:white; border:0; border-radius:7px; cursor:pointer; }
        .new-hamper { display:inline-block; padding:11px 17px; background:#23734a; color:white; text-decoration:none; border-radius:7px; }
      `}</style>

      <h2>My Hampers</h2>
      <Link className="new-hamper" to="/create-hamper">Create New Hamper</Link>

      {error && <p style={{ color: "#c0392b" }}>{error}</p>}
      {hampers.map((hamper) => (
        <div className="hamper-item" key={hamper.id}>
          <h3>{hamper.name}</h3>
          <p>Products: {hamper.items?.length || 0}</p>
          <p>Per-Hamper Total: ₹{hamper.totalAmount ?? "Not calculated"}</p>
          <p>Status: {hamper.status || "SAVED"}</p>

          <div className="hamper-actions">
            <label htmlFor={`qty-${hamper.id}`}>Hampers Qty:</label>
            <input
              id={`qty-${hamper.id}`}
              type="number"
              min="1"
              value={quantities[hamper.id] ?? 1}
              onChange={(e) =>
                setQuantities((prev) => ({ ...prev, [hamper.id]: e.target.value }))
              }
            />
            <button
              onClick={() => handleGenerateQuotation(hamper.id)}
              disabled={generatingId === hamper.id}
            >
              {generatingId === hamper.id ? "Generating..." : "Generate Quotation"}
            </button>
          </div>
        </div>
      ))}

      {hampers.length === 0 && !error && <p>You haven't created any hampers yet.</p>}
    </main>
  );
}
