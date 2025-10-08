// src/services/auditService.js
import { apiFetch } from "./authService.js";

function getUserId() {
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    return me?.id ?? me?.userId ?? me?.appUserId ?? 1;
  } catch {
    return 1;
  }
}

/**
 * Merr audit logs nga API.
 * @param {{ entityType?: string, take?: number, [k: string]: any }} opts
 */
export async function getAudit(opts = {}) {
  const params = new URLSearchParams();

  // Filtrat e zakonshëm
  if (opts.entityType) params.set("entityType", opts.entityType);
  if (opts.take) params.set("take", String(opts.take));

  // Filtër shtesë (p.sh. supplierId) + çdo key tjetër
  Object.entries(opts).forEach(([k, v]) => {
    if (!["entityType", "take"].includes(k) && v != null) {
      params.set(k, String(v));
    }
  });

  // DevImpersonate
  params.set("devUserId", String(getUserId()));

  const url = `/audit?${params.toString()}`;
  const res = await apiFetch(url, { headers: { Accept: "application/json" } });

  if (!res?.ok) {
    const body = await res.text().catch(() => "");
    // log i plotë për debug
    console.error("Audit fetch failed:", res.status, body);
    throw new Error(`Audit HTTP ${res?.status}: ${body || "unknown error"}`);
  }
  return res.json();
}
