import API from "./api";

const customizationService = {
  getMyCustomizations: async () => {
    const res = await API.get("/customizations/my");
    return res.data;
  },

  saveCustomization: async (payload) => {
    const res = await API.post("/customizations", payload);
    return res.data;
  },

  deleteCustomization: async (id) => {
    const res = await API.delete(`/customizations/${id}`);
    return res.data;
  }
};

export default customizationService;
