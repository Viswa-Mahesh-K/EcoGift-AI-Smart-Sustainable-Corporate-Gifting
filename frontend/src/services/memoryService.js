import API from "./api";

const memoryService = {
  getMyMemories: async () => {
    const res = await API.get("/memories/my");
    return res.data;
  },

  createMemory: async (payload) => {
    const res = await API.post("/memories", payload);
    return res.data;
  },

  toggleShare: async (id, isPublicShared) => {
    const res = await API.patch(`/memories/${id}/share`, { isPublicShared });
    return res.data;
  },

  deleteMemory: async (id) => {
    const res = await API.delete(`/memories/${id}`);
    return res.data;
  },

  getSharedMemory: async (shareToken) => {
    const res = await API.get(`/memories/shared/${encodeURIComponent(shareToken)}`);
    return res.data;
  }
};

export default memoryService;
