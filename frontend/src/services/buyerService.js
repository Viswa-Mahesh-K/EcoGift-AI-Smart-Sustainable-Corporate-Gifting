import API from "./api";

const buyerService = {
  getCart: async () => {
    const res = await API.get("/buyer/cart");
    return res.data;
  },

  syncCart: async (items) => {
    const res = await API.put("/buyer/cart", { items });
    return res.data;
  },

  updateCartItemQuantity: async (productId, quantity) => {
    const res = await API.put(`/buyer/cart/items/${productId}`, { quantity });
    return res.data;
  },

  removeCartItem: async (productId) => {
    const res = await API.delete(`/buyer/cart/items/${productId}`);
    return res.data;
  },

  clearCart: async () => {
    const res = await API.delete("/buyer/cart");
    return res.data;
  },

  getWishlist: async () => {
    const res = await API.get("/buyer/wishlist");
    return res.data;
  },

  addToWishlist: async (productId) => {
    const res = await API.post(`/buyer/wishlist/${productId}`);
    return res.data;
  },

  removeFromWishlist: async (productId) => {
    const res = await API.delete(`/buyer/wishlist/${productId}`);
    return res.data;
  },

  getAddresses: async () => {
    const res = await API.get("/buyer/addresses");
    return res.data;
  },

  createAddress: async (payload) => {
    const res = await API.post("/buyer/addresses", payload);
    return res.data;
  },

  updateAddress: async (id, payload) => {
    const res = await API.put(`/buyer/addresses/${id}`, payload);
    return res.data;
  },

  deleteAddress: async (id) => {
    const res = await API.delete(`/buyer/addresses/${id}`);
    return res.data;
  },

  getNotifications: async () => {
    const res = await API.get("/buyer/notifications");
    return res.data;
  },

  markNotificationRead: async (id) => {
    const res = await API.patch(`/buyer/notifications/${id}/read`);
    return res.data;
  },

  markAllNotificationsRead: async () => {
    const res = await API.patch("/buyer/notifications/read-all");
    return res.data;
  }
};

export default buyerService;
