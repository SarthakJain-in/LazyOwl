import { getAuthHeaders } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const API_URL = `${BASE_URL}/api/activity`;

export const activityService = {
  getActivity: async (monthStr) => {
    const response = await fetch(`${API_URL}?month=${monthStr}`, {
      headers: { ...getAuthHeaders() },
    });
    
    if (!response.ok) {
      throw new Error("Failed to fetch daily activity logs");
    }
    
    return response.json();
  },
};
