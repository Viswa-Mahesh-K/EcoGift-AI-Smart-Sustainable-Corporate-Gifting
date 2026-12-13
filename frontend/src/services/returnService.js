import API from "./api";

const returnService = {
  getReturns: async (status = "") => {
    const res = await API.get("/returns", { params: status ? { status } : {} });
    return res.data;
  },

  submitReturn: async (payload) => {
    const res = await API.post("/returns", payload);
    return res.data;
  },

  addSellerNote: async (id, sellerNote) => {
    const res = await API.patch(`/returns/${id}/seller-note`, { sellerNote });
    return res.data;
  },

  adminProcessReturn: async (id, payload) => {
    const res = await API.patch(`/returns/${id}/process`, payload);
    return res.data;
  }
};

export default returnService;
