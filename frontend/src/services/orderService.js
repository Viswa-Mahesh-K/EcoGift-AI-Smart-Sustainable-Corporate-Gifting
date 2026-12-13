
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
  },

  // Admin: Update delivery details
  updateOrderDelivery: async (id, payload) => {
    const response = await API.patch(`/admin/orders/${id}/delivery`, payload);
    return response.data;
  },

  // Download Order Tax Invoice PDF
  downloadInvoicePDF: async (id, filenamePrefix = "invoice") => {
    const response = await API.get(`/orders/${id}/invoice`, {
      responseType: "blob"
    });
    const fileURL = window.URL.createObjectURL(
      new Blob([response.data], { type: "application/pdf" })
    );
    const link = document.createElement("a");
    link.href = fileURL;
    link.download = `${filenamePrefix}-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(fileURL);
  }

};

export default orderService;
