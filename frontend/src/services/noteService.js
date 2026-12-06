import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/notes`;

export const noteService = {
  getAllNotes: () => requestJson(API_URL, {}, "Failed to fetch notes"),

  createNote: (noteData) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(noteData) },
      "Failed to create note"
    ),

  updateNote: (id, noteData) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "PUT", body: JSON.stringify(noteData) },
      "Failed to update note"
    ),

  deleteNote: (id) =>
    requestJson(`${API_URL}/${id}`, { method: "DELETE" }, "Failed to delete note"),
};
