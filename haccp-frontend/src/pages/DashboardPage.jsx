// src/pages/DashboardPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, TrendingUp, Users, AlertTriangle, Calendar, ChevronDown } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Legend, Cell, Tooltip } from "recharts";
import DashboardTrendCard from "../components/DashboardTrendCard.jsx";
import { apiFetch } from "../services/authService.js";

// Theme colors (from :root)
const chartPalette = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

// Works whether apiFetch returns a Response or already JSON
async function fetchJson(url, options) {
  const res = await apiFetch(url, options);
  if (res && typeof res.json === "function") {
    if (!res.ok) return null;
    return await res.json();
  }
  // assume apiFetch already returned parsed JSON
  return res ?? null;
}

export default function DashboardPage() {
  const [range, setRange] = useState("last_90");
  const [period, setPeriod] = useState("year"); // week | month | year (UI only)
  const [kpis, setKpis] = useState({ hazards: 0, ccps: 0, companies: 0, openTasks: 0 });

  // Severity donut (live)
  const [severity, setSeverity] = useState([
    { name: "Low", value: 0 },
    { name: "Medium", value: 0 },
    { name: "High", value: 0 },
    { name: "Critical", value: 0 },
  ]);

  // Recent Activity (live)
  const [recent, setRecent] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  // NEW — Open tasks state
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // Complete task handler
  const completeTask = async (id) => {
    try {
      await fetchJson(`/tasks/${id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(""),
      });
      // remove from list + drop KPI instantly
      setTasks((xs) => xs.filter((x) => x.id !== id));
      setKpis((k) => ({ ...k, openTasks: Math.max(0, (k.openTasks ?? 0) - 1) }));
    } catch (e) {
      console.error("Complete task failed:", e);
    }
  };

  const [loading, setLoading] = useState(false); // KPI overlay

  // Live KPI counts
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await fetchJson("/dashboard/summary");
        if (!data || cancelled) return;
        setKpis({
          hazards: data.hazards ?? 0,
          ccps: data.ccps ?? 0,
          companies: data.companies ?? 0,
          openTasks: data.openTasks ?? 0,
        });
      } catch (e) {
        console.error("Failed to load KPI summary:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load Severity whenever range changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchJson(`/dashboard/severity?range=${encodeURIComponent(range)}`);
        if (!rows || cancelled) return;
        const order = ["Low", "Medium", "High", "Critical"];
        const map = Object.fromEntries((rows || []).map((r) => [r.name, r.value]));
        setSeverity(order.map((n) => ({ name: n, value: map[n] ?? 0 })));
      } catch (e) {
        console.error("Failed to load severity:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [range]);

  // Load Recent whenever range changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingRecent(true);
        // controller expects ?limit=
        const items = await fetchJson(`/dashboard/recent?range=${encodeURIComponent(range)}&limit=10`);
        if (cancelled) return;
        setRecent(items || []);
      } catch (e) {
        console.error("Failed to load recent:", e);
      } finally {
        if (!cancelled) setLoadingRecent(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [range]);

  // NEW — Load today's open tasks once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingTasks(true);
        const list = await fetchJson("/tasks/today"); // defaults to openOnly=true in controller
        if (!cancelled) setTasks(Array.isArray(list) ? list : []);
      } catch (e) {
        console.error("Failed to load today's tasks:", e);
      } finally {
        if (!cancelled) setLoadingTasks(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const heading = useMemo(
    () => (range === "last_30" ? "Last 30 days" : range === "ytd" ? "Year to date" : "Last 90 days"),
    [range]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Dashboard</h1>
          <div className="text-xs text-[var(--muted)] mt-0.5">{heading}</div>
        </div>

        <div className="flex items-center gap-2">
          {/* period segmented control (cosmetic for now) */}
          <div className="hidden sm:flex items-center rounded-xl bg-[var(--card)] p-0.5 ring-1 ring-black/5 shadow-sm">
            {["week", "month", "year"].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs rounded-lg capitalize transition-colors ${
                  period === p
                    ? "bg-[var(--brand-50)] text-[var(--brand-700)] ring-1 ring-black/10"
                    : "text-[var(--muted)] hover:bg-black/5"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* range selector (custom, borderless) */}
          <RangeSelect value={range} onChange={setRange} />

          <Link
            to="/hazards/new"
            className="inline-flex items-center gap-2 rounded-xl text-white px-3 py-2 text-sm shadow bg-[var(--brand-500)] hover:bg-[var(--brand-600)]"
          >
            <Activity className="w-4 h-4" />
            Add Hazard
          </Link>
        </div>
      </div>

      {/* Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={<Activity />} label="Total Hazards" value={kpis.hazards} delta="+6.2%" />
        <StatCard icon={<TrendingUp />} label="CCPs" value={kpis.ccps} delta="+2.1%" />
        <StatCard icon={<Users />} label="Companies" value={kpis.companies} delta="+1" />
        <StatCard icon={<AlertTriangle />} label="Open Tasks" value={kpis.openTasks} delta="-1" />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <DashboardTrendCard range={range} subtitle={heading} />
        </div>

        <Card title="Hazard Severity Mix" subtitle={heading}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={severity} dataKey="value" nameKey="name" outerRadius={90} innerRadius={55}>
                  {severity.map((_, i) => (
                    <Cell key={i} fill={chartPalette[i % chartPalette.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      {/* Activity */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card
          title="Recent Activity"
          action={
            <Link to="/hazards" className="text-sm text-[var(--brand-700)] hover:underline">
              View all
            </Link>
          }
          className="xl:col-span-2"
        >
          <div className="overflow-x-auto">
            {loadingRecent ? (
              <div className="p-4 text-sm text-[var(--muted)]">Loading…</div>
            ) : recent.length === 0 ? (
              <div className="p-4 text-sm text-[var(--muted)]">No recent activity.</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[var(--muted)] border-b">
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Title</th>
                    <th className="py-2 pr-3">When</th>
                    <th className="py-2">By</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={`${r.type}-${r.id}-${r.when}`} className="border-b last:border-none">
                      <td className="py-2 pr-3">
                        <Link
                          to={linkFor(r)}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium
                            bg-[var(--brand-50)] text-[var(--brand-700)] hover:bg-[var(--brand-50)]/70"
                        >
                          {r.type}
                        </Link>
                      </td>
                      <td className="py-2 pr-3">
                        <Link to={linkFor(r)} className="text-[var(--brand-700)] hover:underline">
                          {r.title}
                        </Link>
                      </td>
                      <td className="py-2 pr-3 text-[var(--muted)]">{formatTimeAgo(r.when)}</td>
                      <td className="py-2">{r.by ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>

        <Card
          title="Open Tasks"
          action={<Link to="#" className="text-sm text-[var(--brand-700)] hover:underline">Manage</Link>}
        >
          {loadingTasks ? (
            <div className="p-2 text-sm text-[var(--muted)]">Loading…</div>
          ) : tasks.length === 0 ? (
            <div className="p-2 text-sm text-[var(--muted)]">No tasks due today. 🎉</div>
          ) : (
            <ul className="space-y-2">
              {tasks.map((t) => (
                <li key={t.id} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-gray-300"
                    onChange={() => completeTask(t.id)}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {t.templateName}
                      {t.isOverdue && (
                        <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-600 align-middle">
                          Overdue
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      Due {new Date(t.dueAtUtc).toLocaleString()} • {t.role}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {loading && (
        <div className="fixed inset-0 bg-black/10 backdrop-blur-sm flex items-center justify-center">
          <div className="rounded-2xl bg-white px-4 py-2 shadow text-sm">Loading…</div>
        </div>
      )}
    </div>
  );
}

/* ---------- Helpers ---------- */

function formatTimeAgo(when) {
  const d = new Date(when); // treat as local if no timezone provided
  const now = new Date();
  const diffMs = now - d;
  if (diffMs < 0) return "just now";

  const sec = Math.floor(diffMs / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  const month = Math.floor(day / 30);
  const year = Math.floor(day / 365);

  if (sec < 45) return "just now";
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day < 30) return `${day}d ago`;
  if (month < 12) return `${month}mo ago`;
  return `${year}y ago`;
}

function linkFor(r) {
  // Adjust these to your actual routes
  if (r.type === "CCP") return `/ccps/${r.id}`;
  if (r.type === "Hazard") return `/hazards/${r.id}`;
  if (r.type === "Company") return `/companies/${r.id}`;
  return "#";
}

/* ---------- Reusable UI ---------- */

function Card({ title, subtitle, action, className = "", children }) {
  return (
    <div className={`rounded-2xl bg-[var(--card)] p-4 shadow-sm hover:shadow-md transition-shadow ring-1 ring-black/5 ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-semibold">{title}</h3>
          {subtitle && <span className="text-xs text-[var(--muted)]">{subtitle}</span>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function StatCard({ icon, label, value, delta }) {
  const negative = String(delta).trim().startsWith("-");
  const deltaColor = negative ? "var(--accent-attn)" : "var(--accent-warn)";

  return (
    <div className="rounded-2xl bg-[var(--card)] p-4 shadow-sm hover:shadow-md transition-shadow ring-1 ring-black/5">
      <div className="flex items-center justify-between">
        <div
          className="rounded-xl p-2 text-white"
          style={{ background: "linear-gradient(135deg, var(--brand-600), var(--brand-500))" }}
        >
          {React.cloneElement(icon, { className: "w-5 h-5" })}
        </div>
        <span
          className="text-xs px-2 py-0.5 rounded-full"
          style={{ color: deltaColor, background: "var(--brand-50)" }}
          aria-label="delta"
        >
          {delta}
        </span>
      </div>
      <div className="mt-4">
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        <div className="text-xs text-[var(--muted)] mt-1">{label}</div>
      </div>
    </div>
  );
}

/* ---------- Custom borderless dropdown ---------- */

function RangeSelect({ value, onChange }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);

  React.useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const options = [
    { id: "last_30", label: "Last 30 days" },
    { id: "last_90", label: "Last 90 days" },
    { id: "ytd", label: "Year to date" },
  ];
  const current = options.find((o) => o.id === value)?.label ?? "Select";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--card)] px-3 py-2 text-sm
                   ring-1 ring-black/5 shadow-sm hover:bg-[var(--brand-50)]/40 transition-colors"
      >
        <Calendar className="w-4 h-4 text-[var(--muted)]" />
        <span>{current}</span>
        <ChevronDown className={`w-4 h-4 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-44 overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/10">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                onChange(opt.id);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-sm transition-colors
                         ${
                           value === opt.id
                             ? "bg-[var(--brand-50)] text-[var(--brand-700)]"
                             : "text-[var(--text)] hover:bg-black/5"
                         }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
