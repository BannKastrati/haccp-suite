import React, { useEffect, useRef, useState } from "react";
import { Bell, Loader2, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

const BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : "https://localhost:7053/api");
const N_URL = `${BASE}/notifications`;

async function asJson(res) {
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
}

const api = {
  unreadCount: (userId) => fetch(`${N_URL}/unread-count?userId=${userId}`).then(asJson),
  list: (userId, unreadOnly = false) =>
    fetch(`${N_URL}/mine?userId=${userId}&unreadOnly=${unreadOnly}`).then(asJson),
  markRead: (id, userId) => fetch(`${N_URL}/${id}/read?userId=${userId}`, { method: "POST" }).then(asJson),
  markAllRead: (userId) => fetch(`${N_URL}/read-all?userId=${userId}`, { method: "POST" }).then(asJson),
};

// kohë relative e shpejtë
function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return `${Math.floor(s)}s`;
  const m = s / 60; if (m < 60) return `${Math.floor(m)}m`;
  const h = m / 60; if (h < 24) return `${Math.floor(h)}h`;
  const d = h / 24; return `${Math.floor(d)}d`;
}

// map për navigim
function routeFor(n) {
  const t = String(n.relatedEntityType || "").toLowerCase();
  const id = n.relatedEntityId;
  if (!id) return null;
  if (t === "supplier") return `/suppliers/${id}`;
  if (t === "company") return `/companies/${id}`;
  if (t === "ccp") return `/ccp/${id}`;
  return null;
}

export default function NotificationBell({ userId }) {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const boxRef = useRef(null);

  async function refreshCount() {
    try {
      const { count } = await api.unreadCount(userId);
      setCount(count ?? 0);
    } catch {}
  }
  async function loadList() {
    try {
      setLoading(true);
      const list = await api.list(userId, false);
      setItems(Array.isArray(list) ? list : []);
    } finally { setLoading(false); }
  }

  // polling + event refresh
  useEffect(() => {
    refreshCount();
    const id = setInterval(refreshCount, 15000);
    const handler = () => { refreshCount(); if (open) loadList(); };
    window.addEventListener("notify:refresh", handler);
    return () => { clearInterval(id); window.removeEventListener("notify:refresh", handler); };
  }, [userId, open]);

  // close on click-outside & Esc
  useEffect(() => {
    function onDoc(e) {
      if (!open) return;
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    function onEsc(e) { if (open && e.key === "Escape") setOpen(false); }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onEsc); };
  }, [open]);

  async function onToggle() {
    const next = !open;
    setOpen(next);
    if (next) await loadList();
  }

  async function onMarkRead(id) {
    try {
      await api.markRead(id, userId);
      setItems((arr) => arr.map((x) => (x.id === id ? { ...x, isRead: true } : x)));
      setCount((c) => Math.max(0, c - 1));
    } catch {}
  }

  async function onMarkAllRead() {
    try {
      await api.markAllRead(userId);
      setItems((arr) => arr.map((x) => ({ ...x, isRead: true })));
      setCount(0);
    } catch {}
  }

  function onItemClick(n) {
    const url = routeFor(n);
    if (url) {
      setOpen(false);
      nav(url);
    }
  }

  return (
    <div className="relative" ref={boxRef}>
      <button
        onClick={onToggle}
        className="relative p-2 rounded-xl bg-white hover:bg-[color:var(--brand-50,rgba(37,99,235,.08))]
                   ring-1 ring-[color:var(--brand-200,#bfdbfe)] transition"
        title="Njoftimet"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5 text-[color:var(--brand-700,#1d4ed8)]" />
        {count > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1.5 grid place-items-center
                       text-[10px] font-semibold text-white rounded-full"
            style={{ background: "var(--brand-600, #2563eb)" }}
          >
            {count}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-[22rem] bg-white/95 backdrop-blur-sm 
                     rounded-2xl shadow-2xl ring-1 ring-[color:var(--brand-200,#bfdbfe)]"
        >
          {/* Header */}
          <div className="px-3 py-2 border-b border-[color:var(--brand-100,#dbeafe)]
                          flex items-center justify-between">
            <div className="text-[color:var(--brand-700,#1d4ed8)] font-semibold">Njoftimet</div>
            <button
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg
                         ring-1 ring-[color:var(--brand-300,#93c5fd)]
                         text-[color:var(--brand-700,#1d4ed8)]
                         hover:bg-[color:var(--brand-50,rgba(37,99,235,.06))] transition"
              title="Mark all as read"
            >
              <CheckCheck className="w-3 h-3" /> Mark all
            </button>
          </div>

          {/* List */}
          {loading ? (
            <div className="p-4 text-sm text-gray-500 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Duke ngarkuar…
            </div>
          ) : items.length === 0 ? (
            <div className="p-4 text-sm text-gray-500">Nuk ka njoftime</div>
          ) : (
            <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">
              {items.map((n) => (
                <li
                  key={n.id}
                  onClick={() => onItemClick(n)}
                  className="p-3 flex items-start gap-3 hover:bg-[color:var(--brand-50,rgba(37,99,235,.06))] transition cursor-pointer"
                >
                  <span className={`mt-1 w-2 h-2 rounded-full ${n.isRead ? "bg-gray-300" : "bg-[color:var(--brand-500,#3b82f6)]"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{n.title}</div>
                    {n.message && <div className="text-xs text-gray-600 mt-0.5 line-clamp-2">{n.message}</div>}
                    <div className="text-[10px] text-gray-400 mt-0.5">{timeAgo(n.createdAtUtc)}</div>
                  </div>
                  {!n.isRead && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onMarkRead(n.id); }}
                      className="text-xs px-2 py-1 rounded-lg 
                                 ring-1 ring-[color:var(--brand-300,#93c5fd)] 
                                 text-[color:var(--brand-700,#1d4ed8)]
                                 hover:bg-[color:var(--brand-50,rgba(37,99,235,.06))] transition"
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
