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

export async function getChecklistRunsPaged({ page = 1, pageSize = 10 }) {
  const token = pickToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const url = `${API_BASE}/ChecklistRuns?page=${page}&pageSize=${pageSize}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json(); // { items, total, page, pageSize }
}
export async function getChecklistRun(id) {
  const token = (()=>{
    try{ const me = JSON.parse(localStorage.getItem("me")||"{}"); return me?.jwt || me?.token; }catch{}
    return localStorage.getItem("token") || localStorage.getItem("jwt") || "";
  })();
  const API_BASE = import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api";
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${API_BASE}/ChecklistRuns/${id}`, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json(); // objekti i run-it + items
}
