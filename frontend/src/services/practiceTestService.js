import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/practice-tests`;

export const practiceTestService = {
  generateTest: (config) =>
    requestJson(
      `${API_URL}/generate`,
      { method: "POST", body: JSON.stringify(config) },
      "Failed to generate practice test"
    ),

  submitTest: (payload) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(payload) },
      "Failed to submit practice test"
    ),

  getTests: () =>
    requestJson(API_URL, {}, "Failed to fetch practice test history"),

  getTestById: (id) =>
    requestJson(`${API_URL}/${id}`, {}, "Failed to fetch practice test details"),

  deleteTest: (id) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "DELETE" },
      "Failed to delete practice test"
    ),
};
