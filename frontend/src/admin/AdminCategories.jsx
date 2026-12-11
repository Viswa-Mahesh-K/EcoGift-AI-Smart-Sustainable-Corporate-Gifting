import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import AdminLayout from "./AdminLayout";

export default function AdminCategories() {
  const { showToast } = useStore();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);

  const loadCategories = async () => {
    try {
      const res = await adminService.getCategories();
      setCategories(res.categories || res.content || []);
    } catch {
      showToast("Failed to load categories.", "error");
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getCategories()
      .then((res) => {
        if (active) setCategories(res.categories || res.content || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminService.updateCategory(editingId, { name, description });
        showToast("Category updated!", "success");
      } else {
        await adminService.createCategory({ name, description });
        showToast("Category created!", "success");
      }
      setName("");
      setDescription("");
      setEditingId(null);
      loadCategories();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save category.", "error");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this category?")) return;
    try {
      await adminService.deleteCategory(id);
      showToast("Category deleted.", "info");
      loadCategories();
    } catch (err) {
      showToast(err.response?.data?.message || "Cannot delete category in use.", "error");
    }
  };

  return (
    <AdminLayout title="Category Management" subtitle="Create, rename, and organize storefront categories.">
      <form onSubmit={handleSave} className="surface-card" style={{ padding: 20, marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category name *"
          required
          style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)", minWidth: 200 }}
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)", flex: 1, minWidth: 240 }}
        />
        <button type="submit" className="btn btn-primary btn-sm">
          {editingId ? "Update Category" : "+ Add Category"}
        </button>
        {editingId && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setEditingId(null);
              setName("");
              setDescription("");
            }}
          >
            Cancel
          </button>
        )}
      </form>

      <div style={{ display: "grid", gap: 10 }}>
        {categories.map((cat) => (
          <div key={cat.id} className="surface-card" style={{ padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div>
              <strong>{cat.name}</strong>
              <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>{cat.description || "No description"}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setEditingId(cat.id);
                  setName(cat.name);
                  setDescription(cat.description || "");
                }}
              >
                Edit
              </button>
              <button type="button" className="btn btn-outline btn-sm" style={{ color: "#dc2626" }} onClick={() => handleDelete(cat.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
