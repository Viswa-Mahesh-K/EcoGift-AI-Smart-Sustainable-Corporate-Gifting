
import API from "./api";

const authService = {

  // Register a new corporate buyer
  register: async (userData) => {
    const response = await API.post("/auth/register", userData);
    return response.data;
  },

  // Register a new multi-vendor seller
  registerSeller: async (sellerData) => {
    const response = await API.post("/auth/register/seller", sellerData);
    return response.data;
  },

  // Login buyer, seller, or admin
  login: async (credentials) => {
    const response = await API.post(
      "/auth/login",
      credentials
    );

    const data = response.data;
    const token = data.token || data.accessToken;

    if (token) {
      localStorage.setItem("token", token);
    }

    if (data.user) {
      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );
    }

    return data;
  },

  // Strict admin login
  adminLogin: async (credentials) => {
    const response = await API.post("/auth/admin/login", credentials);
    const data = response.data;
    const token = data.token || data.accessToken;
    if (token) localStorage.setItem("token", token);
    if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
    return data;
  },

  // Protected first-time / authorized admin registration setup
  setupAdmin: async (payload) => {
    const response = await API.post("/auth/admin/setup", payload);
    const data = response.data;
    const token = data.token || data.accessToken;
    if (token) localStorage.setItem("token", token);
    if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
    return data;
  },

  // Get logged-in user profile
  getProfile: async () => {
    const response = await API.get("/auth/profile");
    return response.data;
  },

  updateProfile: async (payload) => {
    const response = await API.put("/auth/profile", payload);
    const updatedUser = response.data?.user || response.data?.data;
    if (updatedUser) {
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
    return response.data;
  },

  // Logout
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  },

  // Get stored user (normalizes legacy CUSTOMER -> BUYER)
  getCurrentUser: () => {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.role === "CUSTOMER") parsed.role = "BUYER";
      return parsed;
    } catch {
      return null;
    }
  },

  // Check login status
  isLoggedIn: () => {
    return Boolean(localStorage.getItem("token"));
  }

};

export default authService;
