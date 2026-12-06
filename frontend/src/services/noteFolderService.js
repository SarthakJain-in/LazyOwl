import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/note-folders`;

export const noteFolderService = {
  getAllFolders: () => requestJson(API_URL, {}, "Failed to fetch note folders"),

  createFolder: (folderData) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(folderData) },
      "Failed to create note folder"
    ),

  updateFolder: (id, folderData) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "PUT", body: JSON.stringify(folderData) },
      "Failed to update note folder"
    ),

  deleteFolder: (id) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "DELETE" },
      "Failed to delete note folder"
    ),
};
