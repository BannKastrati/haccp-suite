import React, { useEffect, useState } from "react";

/* UI helpers */
const Pill = ({ children, className = "" }) =>
  children ? (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs border ${className}`}>
      {children}
    </span>
  ) : null;

function SoftButton({ children, className = "", ...rest }) {
  return (
    <button
      {...rest}
      className={`rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10 shadow-sm hover:bg-black/5 transition-colors ${className}`}
    >
      {children}
    </button>
  );
}

export default function TasksTodayPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const fetchJson = async (url) => {
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(await r.text());
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  };

  async function load() {
    setLoading(true);
    setErr("");
    try {
      // Controller: GET /api/tasks/today (openOnly=true si default)
      const data = await fetchJson("/api/tasks/today");
      const list = Array.isArray(data) ? data : (data?.items ?? data?.Items ?? []);
      setRows(list);
    } catch (e) {
      console.error(e);
      setErr("Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function parseDate(d) {
    try { return d ? new Date(d) : null; } catch { return null; }
  }
  function statusOf(t) {
    const done = t?.isCompleted || t?.completed || !!t?.completedAt;
    if (done) return { label: "Completed", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    const due = parseDate(t?.dueAt || t?.due || t?.time || t?.scheduledFor);
    if (due && due.getTime() < Date.now())
      return { label: "Overdue", cls: "bg-rose-50 text-rose-700 border-rose-200" };
    return { label: "Due", cls: "bg-amber-50 text-amber-800 border-amber-200" };
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold">Today’s Tasks</h2>
        <SoftButton onClick={load}>Refresh</SoftButton>
      </div>

      {err && (
        <div className="mb-4 rounded-xl ring-1 ring-rose-200 bg-rose-50 px-3 py-2 text-rose-700 shadow-sm">
          {err}
        </div>
      )}
      {loading && !err && (
        <div className="rounded-xl ring-1 ring-black/5 bg-white px-4 py-6 shadow-sm">Loading…</div>
      )}

      {!loading && !err && rows.length === 0 && (
        <p className="text-gray-500 italic">No tasks due today.</p>
      )}

      {!loading && !err && rows.length > 0 && (
        <ul className="grid gap-3">
          {rows.map((t) => {
            const st = statusOf(t);
            const title = t?.title || t?.name || "Task";
            const due = t?.time || t?.dueTime || t?.dueAt;
            const role = t?.roleName || t?.role?.name || t?.role;
            const ccp = t?.ccpName || t?.ccp?.name;

            return (
              <li
                key={t.id ?? title}
                className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 hover:shadow-md transition"
              >
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 leading-tight truncate">
                    {title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Pill className={st.cls}>{st.label}</Pill>
                    {due && <Pill className="bg-gray-100 text-gray-700 border-gray-200">Time: {due}</Pill>}
                    {role && <Pill className="bg-gray-100 text-gray-700 border-gray-200">Role: {role}</Pill>}
                    {ccp && <Pill className="bg-indigo-50 text-indigo-700 border-indigo-200">CCP: {ccp}</Pill>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
