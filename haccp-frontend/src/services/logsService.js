// src/services/logsService.js
import { withDev } from "../ui/devUser.js";

const BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "https://localhost:7053/api");

const asJson = async (res) => {
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
};

export const createLog = (dto) =>
  fetch(withDev(`${BASE}/logs`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  }).then(asJson);
