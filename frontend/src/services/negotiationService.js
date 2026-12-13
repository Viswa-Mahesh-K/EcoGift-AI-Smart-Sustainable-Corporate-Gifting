import API from "./api";

const negotiationService = {
  getMyNegotiations: async () => {
    const res = await API.get("/negotiations/my");
    return res.data;
  },

  submitOffer: async (payload) => {
    const res = await API.post("/negotiations", payload);
    return res.data;
  },

  sellerRespond: async (id, payload) => {
    const res = await API.patch(`/negotiations/${id}/respond`, payload);
    return res.data;
  },

  buyerRespond: async (id, action) => {
    const res = await API.patch(`/negotiations/${id}/buyer-respond`, { action });
    return res.data;
  }
};

export default negotiationService;
