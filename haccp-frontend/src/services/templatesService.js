// src/services/templatesService.js
import { withDev } from "../ui/devUser.js";

const BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "https://localhost:7053/api");

const TEMPLATES_URL = `${BASE}/tasks/templates`;
const TASKS_URL = `${BASE}/tasks`;

const asJson = async (res) => {
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
};

export async function getTemplates() {
  const r = await fetch(withDev(TEMPLATES_URL));
  return asJson(r);
}

// Only keep if your API exposes GET /api/tasks/templates/{id}
export async function getTemplate(id) {
  const r = await fetch(withDev(`${TEMPLATES_URL}/${id}`));
  return asJson(r);
}

export async function createTemplate(dto) {
  const r = await fetch(withDev(TEMPLATES_URL), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto), // TaskTemplateDto shape
  });
  return asJson(r); // 201 + JSON
}

export async function updateTemplate(id, dto) {
  const r = await fetch(withDev(`${TEMPLATES_URL}/${id}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...dto, id: Number(id) }),
  });
  return asJson(r); // 204 -> null
}

export async function deleteTemplate(id) {
  const r = await fetch(withDev(`${TEMPLATES_URL}/${id}`), { method: "DELETE" });
  return asJson(r); // 204 -> null
}

export async function scheduleNext(days = 2) {
  const r = await fetch(withDev(`${TASKS_URL}/schedule?days=${days}`), { method: "POST" });
  return asJson(r); // { added: N }
}

export async function previewSchedule(days = 2) {
  const r = await fetch(withDev(`${TASKS_URL}/schedule/preview?days=${days}`));
  return asJson(r); // [{ templateId, name, dueAtUtc, exists }, ...]
}
