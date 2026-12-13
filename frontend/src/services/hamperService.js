
import API from "./api";

const hamperService = {

  // Create a customized hamper
  createHamper: async (hamperData) => {
    const response = await API.post(
      "/hampers",
      hamperData
    );

    return response.data;
  },

  // Get all hampers for logged-in buyer
  getAllHampers: async () => {
    const response = await API.get("/hampers");
    return response.data;
  },

  getMyHampers: async () => {
    const response = await API.get("/hampers");
    return response.data;
  },

  // Get hamper by ID
  getHamperById: async (id) => {
    const response = await API.get(`/hampers/${id}`);
    return response.data;
  },

  // Update hamper
  updateHamper: async (id, hamperData) => {
    const response = await API.put(
      `/hampers/${id}`,
      hamperData
    );

    return response.data;
  },

  // Delete hamper
  deleteHamper: async (id) => {
    const response = await API.delete(`/hampers/${id}`);
    return response.data;
  },

  // Add product to hamper
  addProductToHamper: async (hamperId, itemData) => {
    const response = await API.post(
      `/hampers/${hamperId}/items`,
      itemData
    );

    return response.data;
  },

  // Remove product from hamper
  removeProductFromHamper: async (hamperId, productId) => {
    const response = await API.delete(
      `/hampers/${hamperId}/items/${productId}`
    );

    return response.data;
  }

};

export default hamperService;
