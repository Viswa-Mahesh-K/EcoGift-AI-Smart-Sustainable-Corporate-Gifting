import API from "./api";

const adminService = {
  getDashboard: async () => {
    const res = await API.get("/admin/dashboard");
    return res.data;
  },

  getUsers: async (params = {}) => {
    const res = await API.get("/admin/users", { params });
    return res.data;
  },

  updateUserStatus: async (id, isActive) => {
    const res = await API.patch(`/admin/users/${id}/status`, { isActive });
    return res.data;
  },

  getProducts: async (params = {}) => {
    const res = await API.get("/admin/products", { params });
    return res.data;
  },

  getPendingProducts: async () => {
    const res = await API.get("/admin/products/pending");
    return res.data;
  },

  approveProduct: async (id) => {
    const res = await API.patch(`/admin/products/${id}/approve`);
    return res.data;
  },

  rejectProduct: async (id, rejectionReason) => {
    const res = await API.patch(`/admin/products/${id}/reject`, { rejectionReason });
    return res.data;
  },

  getPayments: async (status = "") => {
    const res = await API.get("/admin/payments", {
      params: status ? { status } : {}
    });
    return res.data;
  },

  refundPayment: async (id, payload = {}) => {
    const res = await API.post(`/admin/payments/${id}/refund`, payload);
    return res.data;
  },

  getSellerEarnings: async () => {
    const res = await API.get("/admin/earnings");
    return res.data;
  },

  getPayouts: async (status = "") => {
    const res = await API.get("/admin/payouts", {
      params: status ? { status } : {}
    });
    return res.data;
  },

  markPayoutPaid: async (id, payload) => {
    const res = await API.patch(`/admin/payouts/${id}/pay`, payload);
    return res.data;
  },

  rejectPayout: async (id, notes) => {
    const res = await API.patch(`/admin/payouts/${id}/reject`, { notes });
    return res.data;
  },

  createDirectManualPayout: async (payload) => {
    const res = await API.post("/admin/payouts/manual", payload);
    return res.data;
  },

  getSettings: async () => {
    const res = await API.get("/admin/settings");
    return res.data;
  },

  updateSettings: async (payload) => {
    const res = await API.put("/admin/settings", payload);
    return res.data;
  }
};

export default adminService;
