import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/practice-topics`;

export const practiceTopicService = {
  getAllTopics: () => requestJson(API_URL, {}, "Failed to fetch practice topics"),

  createTopic: (topicData) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(topicData) },
      "Failed to create practice topic"
    ),

  updateTopic: (id, topicData) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "PUT", body: JSON.stringify(topicData) },
      "Failed to update practice topic"
    ),

  deleteTopic: (id) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "DELETE" },
      "Failed to delete practice topic"
    ),
};
