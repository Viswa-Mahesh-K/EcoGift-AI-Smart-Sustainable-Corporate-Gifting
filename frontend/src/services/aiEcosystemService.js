import API from "./api";

const aiEcosystemService = {
  runGiftDetective: async (payload) => {
    const res = await API.post("/ai/gift-detective", payload);
    return res.data;
  },

  shopByMoods: async (payload) => {
    const res = await API.post("/ai/moods", payload);
    return res.data;
  },

  askPersonalShopper: async (payload) => {
    const res = await API.post("/ai/assistant", payload);
    return res.data;
  },

  checkCompatibility: async (productIds) => {
    const res = await API.post("/ai/compatibility", { productIds });
    return res.data;
  },

  getEmotionScore: async (payload) => {
    const res = await API.post("/ai/emotion-score", payload);
    return res.data;
  },

  getProductSustainability: async (productId) => {
    const res = await API.get(`/products/${productId}/sustainability`);
    return res.data;
  },

  checkCartCombinedShipping: async (items) => {
    const res = await API.post("/products/sustainability/cart-check", { items });
    return res.data;
  }
};

export default aiEcosystemService;
