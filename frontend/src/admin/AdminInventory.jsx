import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import AdminLayout from "./AdminLayout";

export default function AdminInventory() {
  const { showToast } = useStore();
  const [items, setItems] = useState([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [restockQty, setRestockQty] = useState({});

  const refreshInventory = async (onlyLow = lowStockOnly) => {
    try {
      const res = await adminService.getInventory(onlyLow);
      setItems(res.items || res.content || []);
    } catch {
      showToast("Unable to load inventory overview.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getInventory(lowStockOnly)
      .then((res) => {
        if (active) setItems(res.items || res.content || []);
      })
      .catch(() => {
        if (active) showToast("Unable to load inventory overview.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [lowStockOnly, showToast]);

  const handleRestock = async (item) => {
    const qty = Number(restockQty[item.productId]);
    if (!Number.isFinite(qty) || qty <= 0) {
      showToast("Enter a positive restock quantity.", "warning");
      return;
    }
    try {
      await adminService.updateInventory(item.productId, {
        quantity: qty,
        movementType: "RESTOCK",
        note: "Admin inventory replenishment"
      });
      showToast(`Added ${qty} units to ${item.productName}.`, "success");
      setRestockQty((prev) => ({ ...prev, [item.productId]: "" }));
      refreshInventory(lowStockOnly);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update inventory.", "error");
    }
  };

  const filtered = items.filter((item) =>
    `${item.productName} ${item.category}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout
      title="Inventory Management"
      subtitle="Monitor product stock levels, reserved bulk units, low-stock thresholds, and product availability."
    >
      <div
        className="surface-card"
        style={{
          padding: 18,
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${!lowStockOnly ? "btn-primary" : "btn-outline"}`}
            onClick={() => setLowStockOnly(false)}
          >
            All Tracked Products
          </button>
          <button
            type="button"
            className={`btn btn-sm ${lowStockOnly ? "btn-gold" : "btn-outline"}`}
            onClick={() => setLowStockOnly(true)}
          >
            Low-Stock Alerts Only
          </button>
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product or category..."
          style={{
            padding: "9px 14px",
            borderRadius: 10,
            border: "1px solid var(--border)",
            minWidth: 260,
            background: "#FFFFFF"
          }}
        />
      </div>

      <div className="surface-card" style={{ padding: 20, overflowX: "auto" }}>
        {loading ? (
          <div style={{ padding: 24 }}>Loading inventory ledger...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 30, textAlign: "center", color: "var(--text-subtle)" }}>
            No matching inventory items found.
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)", fontSize: 12, color: "var(--text-subtle)", textTransform: "uppercase" }}>
                <th style={{ padding: 12 }}>Product</th>
                <th style={{ padding: 12 }}>Category</th>
                <th style={{ padding: 12 }}>Available Stock</th>
                <th style={{ padding: 12 }}>Reserved</th>
                <th style={{ padding: 12 }}>Reorder Level</th>
                <th style={{ padding: 12 }}>Availability</th>
                <th style={{ padding: 12 }}>Restock Units</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id || item.productId} style={{ borderBottom: "1px solid #F3EDE2", fontSize: 13.5 }}>
                  <td style={{ padding: 12 }}>
                    <strong>{item.productName}</strong>
                  </td>
                  <td style={{ padding: 12, color: "var(--text-subtle)" }}>{item.category}</td>
                  <td style={{ padding: 12 }}>
                    <strong>{item.availableStock}</strong>
                  </td>
                  <td style={{ padding: 12 }}>{item.reservedStock ?? 0}</td>
                  <td style={{ padding: 12 }}>{item.reorderLevel ?? 15}</td>
                  <td style={{ padding: 12 }}>
                    <span
                      className="pill-badge"
                      style={{
                        background:
                          item.availableStock <= 0
                            ? "#fee2e2"
                            : item.isLowStock
                              ? "#FAF7F2"
                              : "#EEF5F0",
                        color:
                          item.availableStock <= 0
                            ? "#991b1b"
                            : item.isLowStock
                              ? "#9E7B3B"
                              : "#166534",
                        borderColor: item.isLowStock ? "#C8A45D" : undefined
                      }}
                    >
                      {item.availableStock <= 0
                        ? "Out of Stock"
                        : item.isLowStock
                          ? "Low Stock"
                          : "In Stock"}
                    </span>
                  </td>
                  <td style={{ padding: 12 }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input
                        type="number"
                        min={1}
                        placeholder="+ Qty"
                        value={restockQty[item.productId] || ""}
                        onChange={(e) =>
                          setRestockQty((prev) => ({ ...prev, [item.productId]: e.target.value }))
                        }
                        style={{
                          width: 78,
                          padding: "6px 8px",
                          borderRadius: 8,
                          border: "1px solid var(--border)",
                          fontSize: 13
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleRestock(item)}
                      >
                        Restock
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
