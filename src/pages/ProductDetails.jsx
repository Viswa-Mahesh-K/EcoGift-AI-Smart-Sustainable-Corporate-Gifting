
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import productService from "../services/productService";

export default function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    productService.getProductById(id)
      .then((res) => setProduct(res.data))
      .catch(() => setError("Product not found."));
  }, [id]);

  if (error) return <p>{error}</p>;
  if (!product) return <p>Loading product...</p>;

  return (
    <main style={{ padding: "40px 7%", fontFamily: "Arial" }}>
      <style>{`
        .detail { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:35px; align-items:center; }
        .detail img { width:100%; max-height:400px; object-fit:cover; border-radius:14px; background:#edf3ed; }
        .detail h2 { color:#205c3b; }
        .detail a { display:inline-block; margin-top:15px; padding:12px 18px; background:#23734a; color:white; text-decoration:none; border-radius:7px; }
      `}</style>

      <div className="detail">
        <img src={product.image || "https://placehold.co/500x400?text=EcoGifts"}
          alt={product.name} />
        <div>
          <h2>{product.name}</h2>
          <p>{product.category}</p>
          <h3>₹{product.price}</h3>
          <p>{product.description}</p>
          <p>Available Stock: {product.stock}</p>
          <p>{product.ecoFriendly ? "🌱 Eco-friendly product" : ""}</p>
          <Link to="/create-hamper">Create a Hamper</Link>
        </div>
      </div>
    </main>
  );
}
