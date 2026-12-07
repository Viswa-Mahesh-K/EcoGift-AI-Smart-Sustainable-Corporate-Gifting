
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import productService from "../services/productService";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const response = await productService.getAllProducts();
      const data = response.data;
      setProducts(Array.isArray(data) ? data : data.products || []);
    } catch {
      setError("Unable to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.category || ""}`
      .toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="products-page">
      <style>{`
        .products-page { padding:35px 6%; font-family:Arial; background:#f8faf7; min-height:70vh; }
        .products-page h2 { color:#205c3b; }
        .search-box { width:100%; max-width:450px; padding:13px; border:1px solid #d5e1d7; border-radius:8px; margin:15px 0 25px; box-sizing:border-box; }
        .product-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:22px; }
        .product { background:white; border:1px solid #e5ebe5; border-radius:12px; overflow:hidden; }
        .product img { width:100%; height:175px; object-fit:cover; background:#edf3ed; }
        .product-info { padding:17px; }
        .product-info h3 { margin:0 0 8px; color:#205c3b; }
        .product-info p { color:#65756a; }
        .product-info a { display:inline-block; padding:10px 15px; background:#23734a; color:white; border-radius:7px; text-decoration:none; }
      `}</style>

      <h2>Explore Sustainable Products</h2>
      <p>Find meaningful gifts for your corporate requirements.</p>

      <input className="search-box" placeholder="Search products..."
        value={search} onChange={(e) => setSearch(e.target.value)} />

      {loading && <p>Loading products...</p>}
      {error && <p>{error}</p>}

      {!loading && (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <article className="product" key={product.id}>
              <img src={product.image || "https://placehold.co/400x250?text=EcoGifts"}
                alt={product.name} />
              <div className="product-info">
                <h3>{product.name}</h3>
                <p>{product.category}</p>
                <strong>₹{product.price}</strong>
                <p>{product.ecoFriendly ? "🌱 Eco-friendly" : "Product"}</p>
                <Link to={`/products/${product.id}`}>View Details</Link>
              </div>
            </article>
          ))}
          {filteredProducts.length === 0 && <p>No products found.</p>}
        </div>
      )}
    </main>
  );
}
