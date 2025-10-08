// src/services/dashboardService.js
import { apiFetch } from "./authService";

const asJson = async (res) => {
  if (!res?.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
};

export const getSummary = (range = "last_90") =>
  apiFetch(`/dashboard/summary?range=${encodeURIComponent(range)}`).then(asJson);

export const getTrend = (range = "last_90") =>
  apiFetch(`/dashboard/trend?range=${encodeURIComponent(range)}`).then(asJson);

export const getSeverity = (range = "last_90") =>
  apiFetch(`/dashboard/severity?range=${encodeURIComponent(range)}`).then(asJson);

export const getRecent = (range = "last_90", limit = 10) =>
  apiFetch(
    `/dashboard/recent?range=${encodeURIComponent(range)}&limit=${encodeURIComponent(
      limit
    )}`
  ).then(asJson);
