import API from "./api";

const roomService = {
  getMyRooms: async () => {
    const res = await API.get("/rooms/my");
    return res.data;
  },

  createRoom: async (title) => {
    const res = await API.post("/rooms", { title });
    return res.data;
  },

  joinByCode: async (code) => {
    const res = await API.post(`/rooms/join/${encodeURIComponent(code)}`);
    return res.data;
  },

  modifyItem: async (roomId, payload) => {
    const res = await API.post(`/rooms/${roomId}/items`, payload);
    return res.data;
  },

  voteItem: async (roomId, productId) => {
    const res = await API.post(`/rooms/${roomId}/vote`, { productId });
    return res.data;
  },

  updateControls: async (roomId, payload) => {
    const res = await API.patch(`/rooms/${roomId}/controls`, payload);
    return res.data;
  },

  splitCheckout: async (roomId, deliveryAddress) => {
    const res = await API.post(`/rooms/${roomId}/split-checkout`, { deliveryAddress, splitEvenly: true });
    return res.data;
  }
};

export default roomService;
