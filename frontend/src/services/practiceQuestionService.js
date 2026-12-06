import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/practice-questions`;

export const practiceQuestionService = {
  getQuestions: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.topicId) params.set("topicId", filters.topicId);
    if (filters.type) params.set("type", filters.type);
    if (filters.difficulty) params.set("difficulty", filters.difficulty);
    if (filters.needsReview !== undefined && filters.needsReview !== "") {
      params.set("needsReview", String(filters.needsReview));
    }
    if (filters.search) params.set("search", filters.search);

    const query = params.toString();
    const url = query ? `${API_URL}?${query}` : API_URL;
    return requestJson(url, {}, "Failed to fetch practice questions");
  },

  createQuestion: (questionData) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(questionData) },
      "Failed to create practice question"
    ),

  updateQuestion: (id, questionData) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "PUT", body: JSON.stringify(questionData) },
      "Failed to update practice question"
    ),

  deleteQuestion: (id) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "DELETE" },
      "Failed to delete practice question"
    ),

  recordAttempt: (id, payload) =>
    requestJson(
      `${API_URL}/${id}/attempt`,
      { method: "PATCH", body: JSON.stringify(payload) },
      "Failed to record question attempt"
    ),

  importQuestions: (topicId, questions) =>
    requestJson(
      `${API_URL}/import`,
      { method: "POST", body: JSON.stringify({ topicId, questions }) },
      "Failed to import practice questions"
    ),
};
