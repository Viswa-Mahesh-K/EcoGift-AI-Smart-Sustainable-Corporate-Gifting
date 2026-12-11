import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import productService from "../services/productService";
import { resolveProductImage } from "../utils/productVisuals";
import AdminLayout from "./AdminLayout";

const emptyForm = {
  name: "",
  category: "Electronics",
  price: "",
  stock: "",
  description: "",
  image: "",
  ecoFriendly: true
};

const CATEGORY_OPTIONS = [
  "Electronics",
  "Watches",
  "Fashion",
  "Shoes",
  "Accessories",
  "Home Products",
  "Beauty & Wellness",
  "Gift Hampers",
  "Eco Deskware",
  "Reusable Drinkware",
  "Organic Wellness",
  "Artisan Packaging",
  "Wedding Gifts",
  "Receptionist & Front Desk"
];

export default function ManageProducts() {
  const { showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadProducts = async () => {
    try {
      const data = await adminService.getProducts();
      setProducts(data.products || data.content || []);
    } catch {
      setError("Unable to load products. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getProducts()
      .then((data) => {
        if (!active) return;
        setProducts(data.products || data.content || []);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load products. Check backend connection.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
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
        showToast("Product updated successfully!", "success");
      } else {
        await productService.addProduct(payload);
        showToast("New product added to catalog!", "success");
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
      category: product.category || "Electronics",
      price: product.price ?? "",
      stock: product.stock ?? "",
      description: product.description || "",
      image: product.image || "",
      ecoFriendly: product.ecoFriendly ?? true
    });
    setEditingId(product.id);
    setShowForm(true);
    setError("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Deactivate this product from the store?")) return;
    try {
      await productService.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast("Product removed from active catalog", "info");
    } catch {
      setError("Unable to delete product.");
    }
  };

  const filteredProducts = products.filter((p) =>
    `${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout
      title="Manage Products"
      subtitle="Add products, update pricing, and monitor real-time inventory stock."
      actions={
        <button
          type="button"
          className="btn btn-accent"
          onClick={() => {
            resetForm();
            setShowForm(true);
            setError("");
          }}
        >
          + Add New Product
        </button>
      }
    >
      <style>{`
        .mp-card {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 22px;
          padding: 24px;
          box-shadow: var(--shadow-sm);
          margin-bottom: 22px;
        }
        .mp-form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 14px;
        }
        .mp-input {
          width: 100%;
          padding: 11px 13px;
          border-radius: 10px;
          border: 1.5px solid var(--border);
          background: var(--cream);
          font-size: 14px;
          margin-top: 6px;
        }
        .mp-table-wrap {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 22px;
          padding: 18px;
          box-shadow: var(--shadow-sm);
          overflow-x: auto;
        }
        .mp-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 720px;
        }
        .mp-table th {
          text-align: left;
          padding: 12px;
          font-size: 11.5px;
          text-transform: uppercase;
          color: var(--text-subtle);
          border-bottom: 1px solid var(--border);
        }
        .mp-table td {
          padding: 12px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 13.5px;
        }
        @media (max-width: 680px) {
          .mp-form-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {showForm && (
        <section className="mp-card">
          <h2 style={{ fontSize: 20, marginBottom: 16 }}>
            {editingId ? "Edit Product" : "Add New Product"}
          </h2>
          <form className="mp-form-grid" onSubmit={handleSubmit}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Product Name</label>
              <input
                className="mp-input"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Category</label>
              <select
                className="mp-input"
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Price (₹)</label>
              <input
                className="mp-input"
                type="number"
                name="price"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Available Stock</label>
              <input
                className="mp-input"
                type="number"
                name="stock"
                min="0"
                value={form.stock}
                onChange={handleChange}
                required
              />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Image URL (optional)</label>
              <input
                className="mp-input"
                type="url"
                name="image"
                value={form.image}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Description</label>
              <textarea
                className="mp-input"
                rows={3}
                name="description"
                value={form.description}
                onChange={handleChange}
              />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 700 }}>
              <input
                type="checkbox"
                name="ecoFriendly"
                checked={form.ecoFriendly}
                onChange={handleChange}
              />
              Eco-Friendly Certified
            </label>

            <div style={{ gridColumn: "1 / -1", display: "flex", gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Product" : "Save Product"}
              </button>
              <button type="button" className="btn btn-outline" onClick={resetForm}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <div style={{ marginBottom: 18 }}>
        <input
          className="mp-input"
          style={{ maxWidth: 400, background: "#ffffff" }}
          placeholder="Search products by name or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="mp-table-wrap">
        {loading ? (
          <div className="skeleton" style={{ height: 240 }} />
        ) : filteredProducts.length === 0 ? (
          <p style={{ padding: 24, textAlign: "center", color: "var(--text-subtle)" }}>
            No products found.
          </p>
        ) : (
          <table className="mp-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <img
                        src={resolveProductImage(product)}
                        alt={product.name}
                        style={{ width: 46, height: 46, borderRadius: 10, objectFit: "cover" }}
                      />
                      <strong>{product.name}</strong>
                    </div>
                  </td>
                  <td>{product.category}</td>
                  <td><strong>₹{Number(product.price).toLocaleString("en-IN")}</strong></td>
                  <td>
                    <span
                      className="pill-badge"
                      style={{
                        background: product.stock <= 15 ? "#fee2e2" : "#d1fae5",
                        color: product.stock <= 15 ? "#b91c1c" : "#065f46"
                      }}
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)" }}>
                        {product.approvalStatus || "APPROVED"}
                      </span>
                      {product.sellerName && (
                        <span style={{ fontSize: 11.5, color: "var(--text-subtle)" }}>
                          {product.sellerName}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: "7px 12px", fontSize: 12 }}
                        onClick={() => handleEdit(product)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ padding: "7px 12px", fontSize: 12 }}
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
    </AdminLayout>
  );
}
