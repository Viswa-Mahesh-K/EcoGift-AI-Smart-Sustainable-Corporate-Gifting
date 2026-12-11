
import API from "./api";

const orderService = {

  // Place a new bulk order from an approved quotation
  placeOrder: async (orderData) => {
    const response = await API.post(
      "/orders",
      orderData
    );

    return response.data;
  },

  // Direct storefront checkout from cart
  checkoutDirect: async (checkoutData) => {
    const response = await API.post("/orders/checkout", checkoutData);
    return response.data;
  },

  // Get all customer orders
  getMyOrders: async () => {
    const response = await API.get("/orders/my-orders");
    return response.data;
  },

  // Get order by ID
  getOrderById: async (id) => {
    const response = await API.get(`/orders/${id}`);
    return response.data;
  },

  // Track order
  trackOrder: async (id) => {
    const response = await API.get(
      `/orders/${id}/track`
    );

    return response.data;
  },

  // Cancel order
  cancelOrder: async (id) => {
    const response = await API.put(
      `/orders/${id}/cancel`
    );

    return response.data;
  },

  // Admin: Get all orders
  getAllOrders: async () => {
    const response = await API.get("/admin/orders");
    return response.data;
  },

  // Admin: Update order status
  updateOrderStatus: async (id, status) => {
    const response = await API.put(
      `/admin/orders/${id}/status`,
      { status }
    );

    return response.data;
  }

};

export default orderService;
