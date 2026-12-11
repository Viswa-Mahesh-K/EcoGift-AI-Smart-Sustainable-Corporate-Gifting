import API from "./api";

const paymentService = {
  getConfig: async () => {
    const res = await API.get("/payments/config");
    return res.data;
  },

  createRazorpayOrder: async (orderId) => {
    const res = await API.post("/payments/razorpay/order", { orderId });
    return res.data;
  },

  verifyRazorpayPayment: async (payload) => {
    const res = await API.post("/payments/razorpay/verify", payload);
    return res.data;
  },

  markPaymentFailure: async (payload) => {
    const res = await API.post("/payments/razorpay/failure", payload);
    return res.data;
  },

  getMyPayments: async () => {
    const res = await API.get("/payments/my");
    return res.data;
  },

  completeSandboxPayment: async (payload) => {
    const res = await API.post("/payments/sandbox/complete", payload);
    return res.data;
  }
};

export default paymentService;
