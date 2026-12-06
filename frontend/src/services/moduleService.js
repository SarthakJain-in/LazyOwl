import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/modules`;

export const moduleService = {
  getModules: () => requestJson(API_URL, {}, "Failed to fetch modules"),

  createModule: (moduleData) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(moduleData) },
      "Failed to create module"
    ),

  updateModule: (id, moduleData) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "PUT", body: JSON.stringify(moduleData) },
      "Failed to update module"
    ),

  reorderModules: (modulesArray) =>
    requestJson(
      `${API_URL}/reorder`,
      { method: "PATCH", body: JSON.stringify({ modules: modulesArray }) },
      "Failed to reorder modules"
    ),

  deleteModule: (id) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "DELETE" },
      "Failed to delete module"
    ),
};
