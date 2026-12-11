import axios from "axios";

export const resolveApiBaseUrl = () => {
  const configured = String(import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
  if (configured) {
    return /\/api$/i.test(configured) ? configured : `${configured}/api`;
  }
  return import.meta.env.DEV ? "http://localhost:8081/api" : "/api";
};

export const resolveWsBaseUrl = () => {
  const configuredWs = String(import.meta.env.VITE_WS_URL || "").trim().replace(/\/+$/, "");
  if (configuredWs) {
    return configuredWs;
  }
  const apiBase = resolveApiBaseUrl();
  if (apiBase.startsWith("/")) {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${window.location.host}`;
  }
  return apiBase.replace(/^http/i, "ws").replace(/\/api$/i, "");
};

const API = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to every authenticated request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle common API errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      console.error(
        "Backend server is not reachable. Check whether the backend is running."
      );
    } else {
      console.error(
        "API Error:",
        error.response.status,
        error.response.data
      );
    }

    return Promise.reject(error);
  }
);

export default API;
