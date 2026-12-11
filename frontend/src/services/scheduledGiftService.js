import API from "./api";

const scheduledGiftService = {
  getMyScheduled: async () => {
    const res = await API.get("/scheduled-gifts/my");
    return res.data;
  },

  createScheduledGift: async (payload) => {
    const res = await API.post("/scheduled-gifts", payload);
    return res.data;
  },

  cancelScheduledGift: async (id) => {
    const res = await API.patch(`/scheduled-gifts/${id}/cancel`);
    return res.data;
  }
};

export default scheduledGiftService;
