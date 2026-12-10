import axios from "axios";

// =====================================
// AXIOS INSTANCE
// =====================================

const api = axios.create({
  baseURL: "http://127.0.0.1:8000",

  headers: {
    "Content-Type": "application/json",
  },
});

// =====================================
// JWT AUTHENTICATION INTERCEPTOR
// =====================================

api.interceptors.request.use(

  (config) => {

    const token = sessionStorage.getItem(
      "access_token"
    );

    // ATTACH JWT TOKEN

    if (
      token &&
      !config.headers.has("Authorization")
    ) {

      config.headers.set(
        "Authorization",
        `Bearer ${token}`
      );

    }

    return config;

  },

  (error) => {

    return Promise.reject(error);

  }

);

export default api;