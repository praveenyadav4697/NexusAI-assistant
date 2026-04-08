import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

// Attach token from localStorage
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (r) => r,
  async (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      const refresh = localStorage.getItem("refresh_token");
      if (refresh) {
        try {
          const res = await axios.post(`${API_URL}/api/v1/auth/refresh`, null, {
            params: { refresh_token: refresh },
          });
          localStorage.setItem("access_token", res.data.access_token);
          error.config.headers.Authorization = `Bearer ${res.data.access_token}`;
          return api(error.config);
        } catch {
          localStorage.clear();
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

export const getStreamUrl = () => `${API_URL}/api/v1`;

// Auth
export const authApi = {
  register: (email: string, password: string, name: string) =>
    api.post("/auth/register", { email, password, name }),
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  me: () => api.get("/auth/me"),
};

// Chat
export const chatApi = {
  listSessions: (archived = false) =>
    api.get("/chat/sessions", { params: { archived } }),
  createSession: (title?: string) =>
    api.post("/chat/sessions", { title }),
  getSession: (id: string) => api.get(`/chat/sessions/${id}`),
  deleteSession: (id: string) => api.delete(`/chat/sessions/${id}`),
};

// Memory
export const memoryApi = {
  list: () => api.get("/memory"),
  add: (fact: string, category: string) => api.post("/memory", { fact, category }),
  delete: (id: string) => api.delete(`/memory/${id}`),
  search: (query: string) => api.post("/memory/search", { query }),
};

// Usage
export const usageApi = {
  summary: (period = "month") => api.get("/usage/summary", { params: { period } }),
};
