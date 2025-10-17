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
  const BASE = (import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api")
    .replace(/\/+$/, ""); // pa slash në fund

  window.fetch = async (input, init = {}) => {
    const inputUrl = typeof input === "string" ? input : input?.url || "";

    // ✅ Gjithmonë ktheji kërkesat relative te /api/... në URL absolute te BASE
    let finalUrl;
    if (/^https?:\/\//i.test(inputUrl)) {
      finalUrl = inputUrl; // absolute -> lëre siç është
    } else {
      // hiq prefiksin /api për të mos pasur /api/api dhe bashkoje me BASE
      const path = inputUrl.replace(/^\/?api\/?/, "");
      finalUrl = `${BASE}/${path}`;
    }

    // Shto Authorization automatikisht
    const token = localStorage.getItem("token");
    const headers = new Headers(
      (typeof input !== "string" && input?.headers) || init.headers || {}
    );
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const res = await originalFetch(finalUrl, { ...init, headers });

    // nëse API kthen 401 -> dil nga llogaria
    if (res.status === 401) {
      logout();
      try { window.location.href = "/login"; } catch {}
    }
    return res;
  };
}

