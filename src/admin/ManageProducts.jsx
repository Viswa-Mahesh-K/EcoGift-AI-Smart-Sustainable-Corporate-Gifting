
import React, { useEffect, useState } from "react";
import productService from "../services/productService";

const emptyForm = {
  name: "",
  category: "Drinkware",
  price: "",
  stock: "",
  description: "",
  image: "",
  ecoFriendly: true
};

export default function ManageProducts() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadProducts = async () => {
    try {
      const data = await productService.getAllProducts();
      setProducts(Array.isArray(data) ? data : data.content || []);
    } catch (err) {
      setError("Unable to load products. Check the backend connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (Number(form.price) < 0 || Number(form.stock) < 0) {
      setError("Price and stock cannot be negative.");
      return;
    }

    setSaving(true);

    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock)
    };

    try {
      if (editingId) {
        await productService.updateProduct(editingId, payload);
        setMessage("Product updated successfully!");
      } else {
        await productService.addProduct(payload);
        setMessage("Product added successfully!");
      }

      resetForm();
      await loadProducts();

    } catch (err) {
      setError(err.response?.data?.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name || "",
      category: product.category || "Drinkware",
      price: product.price ?? "",
      stock: product.stock ?? "",
      description: product.description || "",
      image: product.image || "",
      ecoFriendly: product.ecoFriendly ?? true
    });

    setEditingId(product.id);
    setShowForm(true);
    setError("");
    setMessage("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await productService.deleteProduct(id);
      setProducts(prev => prev.filter(product => product.id !== id));
      setMessage("Product deleted successfully!");
    } catch (err) {
      setError("Unable to delete product.");
    }
  };

  const filteredProducts = products.filter(product =>
    `${product.name} ${product.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <>
      <style>{`
        .manage-products {
          min-height: 100vh;
          padding: 35px 5%;
          background: #f7f9f5;
          color: #234b35;
          font-family: Inter, Arial, sans-serif;
        }

        .mp-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 28px;
        }

        .mp-header h1 {
          font-size: 27px;
          margin: 0 0 8px;
        }

        .mp-header p {
          color: #89958b;
          font-size: 13px;
          margin: 0;
        }

        .mp-primary {
          background: #215d3d;
          color: white;
          padding: 12px 18px;
          border: none;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .mp-primary:hover {
          background: #17472e;
        }

        .mp-search {
          width: 100%;
          max-width: 380px;
          padding: 13px 15px;
          border: 1px solid #e3eae1;
          border-radius: 10px;
          outline: none;
          font-size: 13px;
          background: white;
          margin-bottom: 20px;
          box-sizing: border-box;
        }

        .mp-search:focus,
        .mp-form input:focus,
        .mp-form textarea:focus,
        .mp-form select:focus {
          border-color: #75a77a;
          outline: 2px solid #e2efe1;
        }

        .mp-message {
          padding: 12px;
          border-radius: 9px;
          margin-bottom: 15px;
          font-size: 13px;
          background: #e6f3e6;
          color: #28623c;
        }

        .mp-error {
          background: #ffebeb;
          color: #a52f2f;
        }

        .mp-form-card {
          background: white;
          border: 1px solid #e8eee6;
          border-radius: 15px;
          padding: 25px;
          margin-bottom: 25px;
        }

        .mp-form-card h2 {
          font-size: 18px;
          margin: 0 0 22px;
        }

        .mp-form {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }

        .mp-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .mp-field.full {
          grid-column: 1 / -1;
        }

        .mp-field label {
          font-size: 12px;
          font-weight: 700;
          color: #536a5a;
        }

        .mp-form input,
        .mp-form select,
        .mp-form textarea {
          padding: 12px;
          border: 1px solid #e3eae1;
          border-radius: 8px;
          font-size: 13px;
          font-family: inherit;
          box-sizing: border-box;
          width: 100%;
        }

        .mp-form textarea {
          min-height: 80px;
          resize: vertical;
        }

        .mp-checkbox {
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 12px;
          font-weight: 600;
        }

        .mp-form-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          grid-column: 1 / -1;
        }

        .mp-cancel {
          background: #edf1eb;
          color: #47614e;
          border: none;
          border-radius: 9px;
          padding: 12px 18px;
          cursor: pointer;
        }

        .mp-table-wrap {
          background: white;
          border: 1px solid #e8eee6;
          border-radius: 15px;
          overflow-x: auto;
        }

        .mp-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 700px;
        }

        .mp-table th {
          text-align: left;
          padding: 17px;
          background: #f0f5ee;
          color: #66806b;
          font-size: 11px;
          text-transform: uppercase;
        }

        .mp-table td {
          padding: 15px 17px;
          border-bottom: 1px solid #edf0eb;
          font-size: 12px;
        }

        .mp-product-name {
          font-weight: 750;
          color: #2b5239;
        }

        .mp-eco {
          background: #e5f3e6;
          color: #337345;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 700;
        }

        .mp-actions {
          display: flex;
          gap: 8px;
        }

        .mp-action {
          border: none;
          border-radius: 7px;
          padding: 8px 11px;
          cursor: pointer;
          font-size: 11px;
          font-weight: 700;
        }

        .mp-edit {
          background: #edf2e8;
          color: #426a45;
        }

        .mp-delete {
          background: #fff0ed;
          color: #ba5143;
        }

        .mp-empty {
          padding: 35px;
          text-align: center;
          color: #89958b;
          font-size: 13px;
        }

        @media(max-width: 600px) {
          .manage-products {
            padding: 25px 4%;
          }

          .mp-form {
            grid-template-columns: 1fr;
          }

          .mp-field.full,
          .mp-form-actions {
            grid-column: auto;
          }

          .mp-header h1 {
            font-size: 23px;
          }
        }
      `}</style>

      <main className="manage-products">

        <header className="mp-header">
          <div>
            <h1>Manage Products 🌿</h1>
            <p>Add, update and manage your sustainable products.</p>
          </div>

          <button
            className="mp-primary"
            onClick={() => {
              resetForm();
              setShowForm(true);
              setError("");
              setMessage("");
            }}
          >
            + Add New Product
          </button>
        </header>

        {message && <div className="mp-message">{message}</div>}
        {error && <div className="mp-message mp-error">{error}</div>}

        {showForm && (
          <section className="mp-form-card">
            <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>

            <form className="mp-form" onSubmit={handleSubmit}>

              <div className="mp-field">
                <label>Product Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter product name"
                  required
                />
              </div>

              <div className="mp-field">
                <label>Category</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  <option>Drinkware</option>
                  <option>Stationery</option>
                  <option>Accessories</option>
                  <option>Home Decor</option>
                  <option>Organic Products</option>
                  <option>Packaging</option>
                </select>
              </div>

              <div className="mp-field">
                <label>Price (₹)</label>
                <input
                  type="number"
                  name="price"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="Enter price"
                  required
                />
              </div>

              <div className="mp-field">
                <label>Stock Quantity</label>
                <input
                  type="number"
                  name="stock"
                  min="0"
                  value={form.stock}
                  onChange={handleChange}
                  placeholder="Enter stock"
                  required
                />
              </div>

              <div className="mp-field full">
                <label>Product Image URL</label>
                <input
                  name="image"
                  type="url"
                  value={form.image}
                  onChange={handleChange}
                  placeholder="https://example.com/product.jpg"
                />
              </div>

              <div className="mp-field full">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the product..."
                />
              </div>

              <div className="mp-field full">
                <label className="mp-checkbox">
                  <input
                    type="checkbox"
                    name="ecoFriendly"
                    checked={form.ecoFriendly}
                    onChange={handleChange}
                  />
                  This product is eco-friendly
                </label>
              </div>

              <div className="mp-form-actions">
                <button className="mp-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Product" : "Save Product"}
                </button>

                <button
                  type="button"
                  className="mp-cancel"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              </div>

            </form>
          </section>
        )}

        <input
          className="mp-search"
          placeholder="🔍 Search products by name or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <section className="mp-table-wrap">
          {loading ? (
            <div className="mp-empty">Loading products...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="mp-empty">No products found.</div>
          ) : (
            <table className="mp-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Eco Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map(product => (
                  <tr key={product.id}>
                    <td className="mp-product-name">{product.name}</td>
                    <td>{product.category}</td>
                    <td>₹{Number(product.price).toLocaleString("en-IN")}</td>
                    <td>{product.stock}</td>
                    <td>
                      <span className="mp-eco">
                        {product.ecoFriendly ? "Eco Friendly" : "Standard"}
                      </span>
                    </td>
                    <td>
                      <div className="mp-actions">
                        <button
                          className="mp-action mp-edit"
                          onClick={() => handleEdit(product)}
                        >
                          Edit
                        </button>

                        <button
                          className="mp-action mp-delete"
                          onClick={() => handleDelete(product.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

      </main>
    </>
  );
}
