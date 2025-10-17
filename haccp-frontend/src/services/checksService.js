// src/services/checksService.js
const API_BASE = import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api";

function pickToken() {
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    if (me?.jwt) return me.jwt;
    if (me?.token) return me.token;
  } catch {}
  return localStorage.getItem("token") || localStorage.getItem("jwt") || "";
}

export async function getChecklistRunsPaged({ page = 1, pageSize = 10, companyId } = {}) {
  const token = pickToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const url = new URL(`${API_BASE}/ChecklistRuns`);
  url.searchParams.set("page", page);
  url.searchParams.set("pageSize", pageSize);
  if (companyId) url.searchParams.set("companyId", companyId);

  const res =  await fetch(url.toString(), { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json(); // { items, total, page, pageSize }
}

export async function getChecklistRun(id) {
  const token = (() => {
    try {
      const me = JSON.parse(localStorage.getItem("me") || "{}");
      return me?.jwt || me?.token;
    } catch {}
    return localStorage.getItem("token") || localStorage.getItem("jwt") || "";
  })();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${API_BASE}/ChecklistRuns/${id}`, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
