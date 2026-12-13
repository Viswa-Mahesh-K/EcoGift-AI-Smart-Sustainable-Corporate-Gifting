import api from "./api";

const giftCustomizationService = {
  suggestTheme: async (payloadOrOccasion = "Birthday", items = []) => {
    const body =
      typeof payloadOrOccasion === "string"
        ? { occasion: payloadOrOccasion, items }
        : { occasion: "Birthday", ...payloadOrOccasion };
    const res = await api.post("/gift-customizer/ai-suggest", body);
    return res.data;
  },

  createCustomization: async (payload) => {
    const res = await api.post("/gift-customizer", payload);
    return res.data;
  },

  getDesignLibrary: async () => {
    const res = await api.get("/gift-customizer/designs");
    return res.data;
  },

  getById: async (id) => {
    const res = await api.get(`/gift-customizer/${id}`);
    return res.data;
  },

  deleteDesign: async (id) => {
    const res = await api.delete(`/gift-customizer/${id}`);
    return res.data;
  },

  getPublicPreview: async (shareToken) => {
    const res = await api.get(`/gift-customizer/preview/${encodeURIComponent(shareToken)}`);
    return res.data;
  }
};

export default giftCustomizationService;
