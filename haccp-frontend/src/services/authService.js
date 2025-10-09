// src/services/authService.js

export const API_BASE = import.meta?.env?.VITE_API_BASE ?? '/api';
export const BASE = (API_BASE || '/api').replace(/\/+$/, '');

/** POST /auth/login -> { token, user } */
export async function login(email, password) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export function setAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("me", JSON.stringify(user));
}
export function getToken() { return localStorage.getItem("token"); }
export function logout() { localStorage.removeItem("token"); localStorage.removeItem("me"); }

/** Helper për thirrje relative ndaj /api */
export async function apiFetch(path, options = {}) {
  const url = path.startsWith("http") ? path : `${BASE}${path.startsWith("/") ? "" : "/"}${path}`;
  const token = getToken();
  const headers = { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) { logout(); window.location.href = "/login"; return; }
  return res;
}

export function installAuthFetch() {
  if (window.__authFetchInstalled) return;
  window.__authFetchInstalled = true;

  const originalFetch = window.fetch.bind(window);

  // ✅ njeh edhe URL absolute si API (backend local)
  const BACKEND_ORIGINS = [
    "http://localhost:5272",
    "https://localhost:5272",
    "https://localhost:7053",
    "http://localhost:7053",
  ];

  window.fetch = async (input, init = {}) => {
    const inputUrl = typeof input === "string" ? input : input?.url || "";

    // Ngrije URL-n finale pa dyfishuar /api
    const finalUrl = inputUrl.startsWith("http")
      ? inputUrl
      : (inputUrl.startsWith("/api") || inputUrl.startsWith("api/"))
        ? inputUrl
        : `${BASE}${inputUrl.startsWith("/") ? "" : "/"}${inputUrl}`;

    // ✅ konsideroje API në cilindo nga këto raste:
    const isAbsoluteBackend = BACKEND_ORIGINS.some((o) => finalUrl.startsWith(o));
    const isApi =
      finalUrl.startsWith("/api") ||
      finalUrl.startsWith("api/") ||
      isAbsoluteBackend;

    // Shto Authorization
    const token = getToken();
    const merged = new Headers(
      (typeof input !== "string" && input?.headers) || init.headers || {}
    );
    if (token && isApi && !merged.has("Authorization")) {
      merged.set("Authorization", `Bearer ${token}`);
    }

    const res = await originalFetch(finalUrl, { ...init, headers: merged });

    if (isApi && res.status === 401) {
      logout();
      try { window.location.href = "/login"; } catch {}
    }
    return res;
  };
}
