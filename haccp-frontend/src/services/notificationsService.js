// src/services/notificationsService.js
import { apiFetch } from "./authService";

function resolveUserId(explicitId) {
  if (explicitId != null) return explicitId;
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    return me?.id ?? me?.userId ?? undefined;
  } catch {
    return undefined;
  }
}

const asJson = async (res) => {
  if (!res?.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
};

export const getUnreadCount = (userId) => {
  const uid = resolveUserId(userId);
  const qs = uid != null ? `?userId=${encodeURIComponent(uid)}` : "";
  return apiFetch(`/notifications/unread-count${qs}`).then(asJson);
};

export const getMyNotifications = (userId, unreadOnly = false) => {
  const uid = resolveUserId(userId);
  const params = new URLSearchParams();
  if (uid != null) params.set("userId", String(uid));
  if (unreadOnly) params.set("unreadOnly", "true");
  const qs = params.toString() ? `?${params.toString()}` : "";
  return apiFetch(`/notifications/mine${qs}`).then(asJson);
};

export const markNotificationRead = (id, userId) => {
  const uid = resolveUserId(userId);
  const qs = uid != null ? `?userId=${encodeURIComponent(uid)}` : "";
  return apiFetch(`/notifications/${encodeURIComponent(id)}/read${qs}`, {
    method: "POST",
  }).then(asJson);
};
