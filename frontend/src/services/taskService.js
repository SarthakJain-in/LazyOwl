import { requestJson } from "./authService";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const API_URL = `${BASE_URL}/api/tasks`;

export const taskService = {
  getTasks: () => requestJson(API_URL, {}, "Failed to fetch tasks"),

  createTask: (taskData) =>
    requestJson(
      API_URL,
      { method: "POST", body: JSON.stringify(taskData) },
      "Failed to create task"
    ),

  toggleTask: (id) =>
    requestJson(
      `${API_URL}/${id}/status`,
      { method: "PATCH" },
      "Failed to update task status"
    ),

  updateTask: (id, taskData) =>
    requestJson(
      `${API_URL}/${id}`,
      { method: "PUT", body: JSON.stringify(taskData) },
      "Failed to update task"
    ),

  reorderTasks: (tasksArray) =>
    requestJson(
      `${API_URL}/reorder`,
      { method: "PATCH", body: JSON.stringify({ tasks: tasksArray }) },
      "Failed to reorder tasks"
    ),

  deleteTask: (id) =>
    requestJson(`${API_URL}/${id}`, { method: "DELETE" }, "Failed to delete task"),
};
