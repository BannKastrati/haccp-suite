// src/services/hazardService.js
import { withDev } from "../ui/devUser.js";

const BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "https://localhost:7053/api");

const HAZARDS_URL = `${BASE}/hazards`;

export async function getHazards() {
  const res = await fetch(withDev(HAZARDS_URL));
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function addHazard(payload) {
  const res = await fetch(withDev(HAZARDS_URL), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text()); // 403 for non-Admin/Verifier is expected
  return res.json();
}

export async function deleteHazard(id) {
  const res = await fetch(withDev(`${HAZARDS_URL}/${id}`), { method: "DELETE" });
  if (!res.ok) throw new Error(await res.text()); // 403 for non-Admin is expected
  // 204 -> no body
}

export async function getHazard(id) {
  const res = await fetch(withDev(`${HAZARDS_URL}/${id}`));
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function updateHazard(id, payload) {
  const res = await fetch(withDev(`${HAZARDS_URL}/${id}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    // include id in body to satisfy backend check
    body: JSON.stringify({ id: Number(id), ...payload }),
  });
  if (!res.ok) throw new Error(await res.text()); // 403 for non-Admin/Verifier is expected
  // Some APIs return 200 with JSON, others 204 no content.
  // If you need the updated resource, add: `return res.status === 204 ? null : res.json();`
}
