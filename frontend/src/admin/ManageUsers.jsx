import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import adminService from "../services/adminService";
import AdminLayout from "./AdminLayout";

export default function ManageUsers() {
  const { showToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const roleFilter = (searchParams.get("role") || "").toUpperCase();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    try {
      const res = await adminService.getUsers({
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {})
      });
      setUsers(res.users || res.content || []);
    } catch {
      showToast("Failed to load users.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getUsers({
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {})
      })
      .then((res) => {
        if (active) setUsers(res.users || res.content || []);
      })
      .catch(() => {
        if (active) showToast("Failed to load users.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleFilter, search, showToast]);

  const handleToggleStatus = async (user) => {
    try {
      await adminService.updateUserStatus(user.id, !user.isActive);
      showToast(
        `${user.name} has been ${user.isActive ? "deactivated" : "activated"}.`,
        "success"
      );
      loadUsers();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update user status.", "error");
    }
  };

  return (
    <AdminLayout
      title="User Management"
      subtitle="Manage registered corporate buyers, multi-vendor sellers, and account access."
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
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { label: "All Users", val: "" },
            { label: "Buyers", val: "BUYER" },
            { label: "Sellers", val: "SELLER" },
            { label: "Admins", val: "ADMIN" }
          ].map((tab) => (
            <button
              key={tab.val || "ALL"}
              type="button"
              className={`btn btn-sm ${roleFilter === tab.val ? "btn-primary" : "btn-outline"}`}
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                if (tab.val) next.set("role", tab.val);
                else next.delete("role");
                setSearchParams(next, { replace: true });
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, business..."
          style={{
            padding: "9px 14px",
            borderRadius: 10,
            border: "1px solid var(--border)",
            minWidth: 240
          }}
        />
      </div>

      <div className="surface-card" style={{ padding: 22, overflowX: "auto" }}>
        {loading ? (
          <p>Loading accounts...</p>
        ) : users.length === 0 ? (
          <p style={{ color: "var(--text-subtle)" }}>No matching user accounts found.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                <th style={{ padding: 11 }}>Name / Business</th>
                <th style={{ padding: 11 }}>Email</th>
                <th style={{ padding: 11 }}>Role</th>
                <th style={{ padding: 11 }}>GSTIN</th>
                <th style={{ padding: 11 }}>Status</th>
                <th style={{ padding: 11 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: "1px solid rgba(167,139,250,0.12)" }}>
                  <td style={{ padding: 11 }}>
                    <strong>{u.name}</strong>
                    {u.businessName && (
                      <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>{u.businessName}</div>
                    )}
                  </td>
                  <td style={{ padding: 11 }}>{u.email}</td>
                  <td style={{ padding: 11 }}>
                    <span
                      className="pill-badge"
                      style={{
                        background:
                          u.role === "ADMIN"
                            ? "#ede9fe"
                            : u.role === "SELLER"
                              ? "#ffedd5"
                              : "#dbeafe",
                        color:
                          u.role === "ADMIN"
                            ? "#5b21b6"
                            : u.role === "SELLER"
                              ? "#9a3412"
                              : "#1e40af"
                      }}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td style={{ padding: 11 }}>{u.gstin || "—"}</td>
                  <td style={{ padding: 11, fontWeight: 700, color: u.isActive !== false ? "#059669" : "#dc2626" }}>
                    {u.isActive !== false ? "Active" : "Suspended"}
                  </td>
                  <td style={{ padding: 11 }}>
                    {u.role !== "ADMIN" && (
                      <button
                        type="button"
                        className={`btn btn-sm ${u.isActive !== false ? "btn-outline" : "btn-primary"}`}
                        onClick={() => handleToggleStatus(u)}
                      >
                        {u.isActive !== false ? "Deactivate" : "Activate"}
                      </button>
                    )}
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
