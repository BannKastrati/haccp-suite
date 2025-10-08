// src/services/tasksService.js
import { apiFetch } from "./authService";

const asJson = async (res) => {
  if (!res?.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
};

/** Tasks due today */
export const getTodayTasks = () => apiFetch("/tasks/today").then(asJson);

// alias që të mbulojmë edhe emra të tjerë të përdorur diku
export const getToday = getTodayTasks;
export const getTasksToday = getTodayTasks;

/** (opsionale) lista e të gjitha detyrave */
export const getAllTasks = (q) => {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  return apiFetch(`/tasks${qs}`).then(asJson);
};
export const getAll = getAllTasks;

/** (opsionale) shëno si e kryer */
export const completeTask = (id) =>
  apiFetch(`/tasks/${encodeURIComponent(id)}/complete`, { method: "POST" }).then(asJson);
