
import { useEffect, useState } from "react";
import hamperService from "../services/hamperService";
import { Link } from "react-router-dom";

export default function MyHamper() {
  const [hampers, setHampers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    hamperService.getAllHampers()
      .then((res) => {
        const data = res.data;
        setHampers(Array.isArray(data) ? data : data.hampers || []);
      })
      .catch(() => setError("Unable to load your hampers."));
  }, []);

  return (
    <main style={{ padding: "35px 6%", fontFamily: "Arial", minHeight: "70vh" }}>
      <style>{`
        .hamper-item { padding:20px; margin:15px 0; background:#f4f8f3; border-radius:10px; }
        .hamper-item h3 { color:#205c3b; }
        .new-hamper { display:inline-block; padding:11px 17px; background:#23734a; color:white; text-decoration:none; border-radius:7px; }
      `}</style>

      <h2>My Hampers</h2>
      <Link className="new-hamper" to="/create-hamper">Create New Hamper</Link>

      {error && <p>{error}</p>}
      {hampers.map((hamper) => (
        <div className="hamper-item" key={hamper.id}>
          <h3>{hamper.name}</h3>
          <p>Products: {hamper.items?.length || 0}</p>
          <p>Total: ₹{hamper.totalAmount ?? "Not calculated"}</p>
        </div>
      ))}

      {hampers.length === 0 && !error && <p>You haven't created any hampers yet.</p>}
    </main>
  );
}
