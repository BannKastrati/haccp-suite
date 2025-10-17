// src/services/peopleService.js
const BASE = (import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api").replace(/\/+$/, "");
function auth() {
  const me = JSON.parse(localStorage.getItem("me") || "{}");
  const token = me?.jwt || me?.token || localStorage.getItem("token") || localStorage.getItem("jwt") || "";
  return token ? { Authorization: `Bearer ${token}` } : {};
}
const u = (p) => `${BASE}${p.startsWith("/") ? "" : "/"}${p}`;

function qs(params) {
  const sp = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== "") sp.set(k, v);
  });
  return sp.toString();
}

export async function listPeople({ search = "", role = "", status = "", page = 1, pageSize = 20 } = {}) {
  const res = await fetch(u(`/CompanyUsers?${qs({ search, role, status, page, pageSize })}`), {
    headers: { ...auth() },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function createPerson({ fullName, email, tempPassword }) {
  const body = tempPassword ? { fullName, email, tempPassword } : { fullName, email };
  const res = await fetch(u(`/CompanyUsers`), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...auth() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resetPassword(id, newPassword = "") {
  const body = newPassword ? { newPassword, generateRandom: false } : { generateRandom: true };
  const res = await fetch(u(`/CompanyUsers/${id}/reset-password`), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...auth() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function setUserActive(id, makeActive) {
  const path = makeActive ? "activate" : "deactivate";
  const res = await fetch(u(`/CompanyUsers/${id}/${path}`), {
    method: "POST",
    headers: { ...auth() },
  });
  if (!res.ok) throw new Error(await res.text());
  return { isActive: makeActive };
}
