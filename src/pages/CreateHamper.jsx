
import { useEffect, useState } from "react";
import productService from "../services/productService";
import hamperService from "../services/hamperService";
import { useNavigate } from "react-router-dom";

export default function CreateHamper() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState({});
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    productService.getAllProducts()
      .then((res) => {
        const data = res.data;
        setProducts(Array.isArray(data) ? data : data.products || []);
      })
      .catch(() => setError("Unable to load products."));
  }, []);

  const updateQuantity = (id, quantity) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (quantity <= 0) delete next[id];
      else next[id] = quantity;
      return next;
    });
  };

  const total = products.reduce((sum, product) => {
    return sum + (Number(product.price) || 0) * (selected[product.id] || 0);
  }, 0);

  const createHamper = async () => {
    if (!name.trim()) {
      setError("Enter a hamper name.");
      return;
    }

    const items = Object.entries(selected).map(([productId, quantity]) => ({
      productId,
      quantity
    }));

    if (!items.length) {
      setError("Select at least one product.");
      return;
    }

    try {
      const response = await hamperService.createHamper({
        name,
        items
      });
      const hamperId = response.data.id;
      navigate(hamperId ? `/my-hamper?id=${hamperId}` : "/my-hamper");
    } catch (err) {
      setError(err.response?.data?.message || "Could not create hamper.");
    }
  };

  return (
    <main className="create-page">
      <style>{`
        .create-page { padding:35px 6%; background:#f8faf7; min-height:70vh; font-family:Arial; }
        .create-page h2 { color:#205c3b; }
        .hamper-name { width:100%; max-width:400px; padding:12px; border:1px solid #d5e1d7; border-radius:7px; box-sizing:border-box; margin:12px 0 25px; }
        .choose-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:18px; }
        .choose-card { padding:18px; background:white; border:1px solid #e3ebe4; border-radius:10px; }
        .choose-card input { width:65px; padding:8px; }
        .create-page button { background:#23734a; color:white; border:0; padding:12px 20px; border-radius:7px; cursor:pointer; }
      `}</style>

      <h2>Create Your Custom Hamper</h2>
      <p>Select products and specify the quantity for each one.</p>

      <input className="hamper-name" placeholder="Enter hamper name"
        value={name} onChange={(e) => setName(e.target.value)} />

      {error && <p>{error}</p>}

      <div className="choose-grid">
        {products.map((product) => (
          <div className="choose-card" key={product.id}>
            <h3>{product.name}</h3>
            <p>₹{product.price}</p>
            <label>Quantity: </label>
            <input type="number" min="0" value={selected[product.id] || 0}
              onChange={(e) => updateQuantity(product.id, Number(e.target.value))} />
          </div>
        ))}
      </div>

      <h3>Estimated Total: ₹{total.toFixed(2)}</h3>
      <button onClick={createHamper}>Create Hamper</button>
    </main>
  );
}
