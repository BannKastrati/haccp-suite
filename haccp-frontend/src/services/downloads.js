// src/services/downloads.js
export const API_BASE =
  import.meta?.env?.VITE_API_BASE_URL || "https://localhost:7053";

function toQuery(obj = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== "") p.set(k, v);
  }
  return p.toString();
}

/** Shkarkon një file nga API si blob dhe e ruan lokalisht */
export async function download(
  path,
  { query = {}, headers = {}, filename = "download.bin" } = {}
) {
  const qs = toQuery(query);
  const url =
    (path.startsWith("http") ? "" : API_BASE) + path + (qs ? `?${qs}` : "");

  const res = await fetch(url, {
    method: "GET",
    headers: { Accept: "*/*", ...headers },
    credentials: "include",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}${text ? ` – ${text.slice(0,120)}` : ""}`);
  }

  const blob = await res.blob();
  const a = document.createElement("a");
  const href = URL.createObjectURL(blob);
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}
