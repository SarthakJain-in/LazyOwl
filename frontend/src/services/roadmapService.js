import { authFetch, requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/roadmaps`;

export const roadmapService = {
  getAllRoadmaps: () => requestJson(API_URL, {}, "Failed to fetch roadmaps"),

  createRoadmap: (roadmapData) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(roadmapData) },
      "Failed to create roadmap"
    ),

  updateRoadmap: (id, roadmapData) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "PUT", body: JSON.stringify(roadmapData) },
      "Failed to update roadmap"
    ),

  generateRoadmap: (topic, category) =>
    requestJson(
      `${API_URL}/generate`,
      { method: "POST", body: JSON.stringify({ topic, category }) },
      "Failed to generate roadmap with AI"
    ),

  toggleRoadmapActive: (id) =>
    requestJson(
      `${API_URL}/${id}/active`,
      { method: "PATCH" },
      "Failed to toggle roadmap"
    ),

  deleteRoadmap: (id) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "DELETE" },
      "Failed to delete roadmap"
    ),

  importRoadmapFromPDF: (file, category) => {
    const formData = new FormData();
    formData.append("pdfFile", file);
    if (category) {
      formData.append("category", category);
    }

    return requestJson(
      `${API_URL}/import-pdf`,
      { method: "POST", body: formData },
      "Failed to import roadmap from PDF"
    );
  },

  downloadSamplePDF: async () => {
    const response = await authFetch(`${API_URL}/sample-pdf`);
    if (!response.ok) throw new Error("Failed to download sample PDF");
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-roadmap-template.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
};
