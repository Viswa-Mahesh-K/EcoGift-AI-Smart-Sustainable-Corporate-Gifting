
import API from "./api";

const authService = {

  // Register a new corporate customer
  register: async (userData) => {
    const response = await API.post(
      "/auth/register",
      userData
    );

    return response.data;
  },

  // Login customer or admin
  login: async (credentials) => {
    const response = await API.post(
      "/auth/login",
      credentials
    );

    const data = response.data;

    // Save JWT token
    const token = data.token || data.accessToken;

    if (token) {
      localStorage.setItem("token", token);
    }

    // Save user information if returned
    if (data.user) {
      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );
    }

    return data;
  },

  // Get logged-in user profile
  getProfile: async () => {
    const response = await API.get("/auth/profile");
    return response.data;
  },

  // Logout
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  },

  // Get stored user
  getCurrentUser: () => {
    const user = localStorage.getItem("user");

    return user ? JSON.parse(user) : null;
  },

  // Check login status
  isLoggedIn: () => {
    return Boolean(localStorage.getItem("token"));
  }

};

export default authService;
