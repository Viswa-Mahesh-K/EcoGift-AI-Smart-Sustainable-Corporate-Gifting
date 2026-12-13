
import API from "./api";

const recommendationService = {

  // Get AI product recommendations
  getRecommendations: async (requirements) => {
    const response = await API.post(
      "/recommendations",
      requirements
    );

    return response.data;
  },

  // Get suggested hampers
  getSuggestedHampers: async (requirements) => {
    const response = await API.post(
      "/recommendations/hampers",
      requirements
    );

    return response.data;
  },

  // Natural language product search
  smartSearch: async (query) => {
    const response = await API.get(
      "/recommendations/search",
      {
        params: { query }
      }
    );

    return response.data;
  }

};

export default recommendationService;
