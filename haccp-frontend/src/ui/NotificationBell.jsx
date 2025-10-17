// src/ui/NotificationBell.jsx
import React, { useEffect, useRef, useState } from "react";
import { Bell, Loader2, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../services/authService.js";

async function asJson(res) {
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
}

const api = {
  unreadCount: () => apiFetch("/notifications/unread-count").then(asJson),
  list: (unreadOnly = false) =>
    apiFetch(`/notifications/mine?unreadOnly=${unreadOnly}`).then(asJson),
  markRead: (id) => apiFetch(`/notifications/${id}/read`, { method: "POST" }).then(asJson),
  markAllRead: () => apiFetch(`/notifications/read-all`, { method: "POST" }).then(asJson),
};

function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return `${Math.floor(s)}s`;
  const m = s / 60; if (m < 60) return `${Math.floor(m)}m`;
  const h = m / 60; if (h < 24) return `${Math.floor(h)}h`;
  const d = h / 24; return `${Math.floor(d)}d`;
}

function routeFor(n) {
  const t = String(n.relatedEntityType || "").toLowerCase();
  const id = n.relatedEntityId;
  if (!id) return null;
  if (t === "supplier") return `/suppliers/${id}`;
  if (t === "company") return `/companies/${id}`;
  if (t === "ccp") return `/ccp/${id}`;
  return null;
}

export default function NotificationBell() {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const boxRef = useRef(null);

  async function refreshCount() {
    try {
      const { count } = await api.unreadCount();
      setCount(count ?? 0);
    } catch {}
  }
  async function loadList() {
    setLoading(true);
    try {
      const list = await api.list(false);
      setItems(Array.isArray(list) ? list : []);
    } finally { setLoading(false); }
  }

  useEffect(() => {
    refreshCount();
    const id = setInterval(refreshCount, 15000);
    const handler = () => { refreshCount(); if (open) loadList(); };
    window.addEventListener("notify:refresh", handler);
    return () => { clearInterval(id); window.removeEventListener("notify:refresh", handler); };
  }, [open]);

  useEffect(() => {
    function onDoc(e) { if (open && boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); }
    function onEsc(e) { if (open && e.key === "Escape") setOpen(false); }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onEsc); };
  }, [open]);

  const onToggle = async () => { const next = !open; setOpen(next); if (next) await loadList(); };
  const onMarkRead = async (id) => { try { await api.markRead(id); setItems(a=>a.map(x=>x.id===id?{...x,isRead:true}:x)); setCount(c=>Math.max(0,c-1)); } catch{} };
  const onMarkAllRead = async () => { try { await api.markAllRead(); setItems(a=>a.map(x=>({...x,isRead:true}))); setCount(0); } catch{} };
  const onItemClick = (n) => { const url = routeFor(n); if (url) { setOpen(false); nav(url); } };

  return (
    <div className="relative" ref={boxRef}>
      <button
        onClick={onToggle}
        className="relative p-2 rounded-xl bg-white hover:bg-[var(--brand-50)]
                   ring-1 ring-[var(--brand-200)] transition"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5 text-[var(--brand-700)]" />
        {count > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1.5 grid place-items-center
                       text-[10px] font-semibold text-white rounded-full"
            style={{ background: "var(--brand-600)" }}
          >
            {count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[22rem] bg-white/95 backdrop-blur-sm 
                        rounded-2xl shadow-2xl ring-1 ring-[var(--brand-200)]">
          <div className="px-3 py-2 border-b border-[var(--brand-100)]
                          flex items-center justify-between">
            <div className="text-[var(--brand-700)] font-semibold">Notifications</div>
            <button
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg
                         ring-1 ring-[var(--brand-300)]
                         text-[var(--brand-700)]
                         hover:bg-[var(--brand-50)] transition"
              title="Mark all as read"
            >
              <CheckCheck className="w-3 h-3" /> Mark all
            </button>
          </div>

          {loading ? (
            <div className="p-4 text-sm text-gray-500 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading…
            </div>
          ) : items.length === 0 ? (
            <div className="p-4 text-sm text-gray-500">No notifications</div>
          ) : (
            <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">
              {items.map((n) => (
                <li key={n.id} onClick={() => onItemClick(n)}
                    className="p-3 flex items-start gap-3 hover:bg-[var(--brand-50)] transition cursor-pointer">
                  <span className={`mt-1 w-2 h-2 rounded-full ${n.isRead ? "bg-gray-300" : "bg-[var(--brand-500)]"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{n.title}</div>
                    {n.message && <div className="text-xs text-gray-600 mt-0.5 line-clamp-2">{n.message}</div>}
                    <div className="text-[10px] text-gray-400 mt-0.5">{timeAgo(n.createdAtUtc)}</div>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onMarkRead(n.id); }}
                      className="text-xs px-2 py-1 rounded-lg ring-1 ring-[var(--brand-300)]
                                 text-[var(--brand-700)] hover:bg-[var(--brand-50)] transition"
                    >
                      Mark read
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
