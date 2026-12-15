import API from "./api";

const sellerService = {
  getDashboard: async () => {
    const res = await API.get("/seller/dashboard");
    return res.data;
  },

  getProfile: async () => {
    const res = await API.get("/seller/profile");
    return res.data;
  },

  updateProfile: async (payload) => {
    const res = await API.put("/seller/profile", payload);
    const updatedUser = res.data?.user || res.data?.profile || res.data?.data;
    if (updatedUser) {
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
    return res.data;
  },

  getProducts: async (approvalStatus = "") => {
    const res = await API.get("/seller/products", {
      params: approvalStatus ? { approvalStatus } : {}
    });
    return res.data;
  },

  getProductById: async (id) => {
    const res = await API.get(`/seller/products/${id}`);
    return res.data;
  },

  createProduct: async (payload) => {
    const res = await API.post("/products", payload);
    return res.data;
  },

  updateProduct: async (id, payload) => {
    const res = await API.put(`/products/${id}`, payload);
    return res.data;
  },

  resubmitProduct: async (id) => {
    const res = await API.patch(`/products/${id}/resubmit`);
    return res.data;
  },

  deleteProduct: async (id) => {
    const res = await API.delete(`/products/${id}`);
    return res.data;
  },

  getOrders: async (status = "") => {
    const res = await API.get("/seller/orders", {
      params: status ? { status } : {}
    });
    return res.data;
  },

  updateOrderStatus: async (orderId, status) => {
    const res = await API.patch(`/seller/orders/${orderId}/status`, { status });
    return res.data;
  },

  updateOrderDelivery: async (orderId, payload) => {
    const res = await API.patch(`/seller/orders/${orderId}/delivery`, payload);
    return res.data;
  },

  getEarnings: async () => {
    const res = await API.get("/seller/earnings");
    return res.data;
  },

  getPayouts: async () => {
    const res = await API.get("/seller/payouts");
    return res.data;
  },

  requestPayout: async (payload = {}) => {
    const res = await API.post("/seller/payouts/request", payload);
    return res.data;
  },

  generateStory: async (payload) => {
    const res = await API.post("/seller/ai/story", payload);
    return res.data;
  },

  getGrowthAdvisor: async () => {
    const res = await API.get("/seller/growth-advisor");
    return res.data;
  }
};

export default sellerService;
