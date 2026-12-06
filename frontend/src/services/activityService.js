import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const API_URL = `${BASE_URL}/api/activity`;

export const activityService = {
  getActivity: (monthStr) =>
    requestJson(
      `${API_URL}?month=${monthStr}`,
      {},
      "Failed to fetch daily activity logs"
    ),
};
