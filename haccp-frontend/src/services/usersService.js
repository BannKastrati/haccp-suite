import { apiFetch } from "./authService.js";

export async function listUsers({ role, companyId } = {}) {
  const params = new URLSearchParams();
  if (role) params.set("role", role);
  if (companyId != null) params.set("companyId", String(companyId));
  const res = await apiFetch(`/admin/users?${params.toString()}`);
  if (!res) return [];
  return res.json();
}

export async function createUser({ email, displayName, role, companyId, password }) {
  const res = await apiFetch("/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, displayName, role, companyId, password }),
  });
  if (!res || !res.ok) {
    const text = res ? await res.text() : "Unauthorized";
    throw new Error(text);
  }
  return res.json(); // { user, tempPassword? }
}
