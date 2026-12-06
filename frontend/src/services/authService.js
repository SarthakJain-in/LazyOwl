const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/auth`;

export const authService = {
  register: async (userData) => {
    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to register");

    // Save user and token to local storage
    if (data.token) {
      localStorage.setItem("user", JSON.stringify(data));
    }
    return data;
  },

  login: async (userData) => {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to login");

    if (data.token) {
      localStorage.setItem("user", JSON.stringify(data));
    }
    return data;
  },

  logout: () => {
    localStorage.removeItem("user");
  },

  addFocusTime: async (focusSeconds) => {
    const numericSeconds = Number(focusSeconds);
    const d = new Date();
    const localDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return requestJson(
      `${API_URL}/focus`,
      {
        method: "PATCH",
        body: JSON.stringify({ focusSeconds: numericSeconds, localDate }),
      },
      "Failed to update focus time"
    );
  },

  // Helper: Get the current user from localStorage (returns null if token is expired)
  getCurrentUser: () => {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed?.token || isTokenExpired(parsed.token)) {
        localStorage.removeItem("user");
        return null;
      }
      return parsed;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  },
};

// Helper: Check if a JWT token is expired (client-side exp check)
export const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

// Helper: Trigger global logout when any API call receives 401 Unauthorized
export const handleUnauthorized = () => {
  localStorage.removeItem("user");
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:unauthorized"));
  }
};

// Helper: Returns auth headers with Bearer token for protected API calls
export const getAuthHeaders = () => {
  const user = authService.getCurrentUser();
  return user?.token
    ? { Authorization: `Bearer ${user.token}` }
    : {};
};

// Helper: Authenticated fetch that attaches Bearer token and handles 401 globally
export const authFetch = async (url, options = {}) => {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
    ...getAuthHeaders(),
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });
  if (response.status === 401) {
    handleUnauthorized();
  }
  return response;
};

// Helper: Authenticated JSON request with unified 401 handling and error parsing
export const requestJson = async (
  url,
  options = {},
  fallbackMessage = "Request failed"
) => {
  const response = await authFetch(url, options);
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || fallbackMessage);
  }
  return response.json();
};
