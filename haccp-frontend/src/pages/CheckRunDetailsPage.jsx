// src/pages/CheckRunDetailsPage.jsx
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { getChecklistRun } from "../services/checksService.js";
import { ArrowLeft, CheckCircle2, XCircle, Clock3 } from "lucide-react";

/* ---------- UI bits ---------- */

function StatusBadge({ status }) {
  const s = String(status || "").toLowerCase();
  const isCompleted = s === "completed";
  const color = isCompleted
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
    : "bg-amber-50 text-amber-700 ring-amber-200";

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1 ${color}`}>
      {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock3 className="w-3.5 h-3.5" />}
      {status}
    </span>
  );
}

function BoolPill({ value }) {
  const yes = value === true || String(value).toLowerCase() === "true";
  const base = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1";
  return yes ? (
    <span className={`${base} bg-emerald-50 text-emerald-700 ring-emerald-200`}>
      <CheckCircle2 className="w-3.5 h-3.5" /> Yes
    </span>
  ) : (
    <span className={`${base} bg-rose-50 text-rose-700 ring-rose-200`}>
      <XCircle className="w-3.5 h-3.5" /> No
    </span>
  );
}

function TinyMeta({ label, children }) {
  return (
    <div className="rounded-xl bg-white ring-1 ring-black/5 shadow-sm px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-gray-500">{label}</div>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}

/* ---------- helpers ---------- */

function parseNote(noteOrJson) {
  if (!noteOrJson) return "";
  try {
    const v = JSON.parse(noteOrJson);
    if (typeof v === "string") return v;
    if (v?.text) return v.text;
    if (v?.note) return v.note;
    return noteOrJson;
  } catch {
    return noteOrJson;
  }
}

/* ---------- Value rendering ---------- */

function ValueCell({ it }) {
  // the backend sends: yesNo, number, dateTime, temperature, selectedOptionsJson
  if (it?.yesNo != null) return <BoolPill value={it.yesNo} />;

  if (typeof it?.temperature === "number") {
    return <span className="font-medium">{it.temperature}°C</span>;
  }

  if (typeof it?.number === "number") {
    return <span className="font-medium">{it.number}</span>;
  }

  if (it?.dateTime) {
    const d = new Date(it.dateTime);
    return <span className="font-medium">{d.toLocaleString()}</span>;
  }

  if (it?.selectedOptionsJson) {
    try {
      const obj = JSON.parse(it.selectedOptionsJson);
      // common shapes: { note, photo }, ["opt1","opt2"], {text:"..."}
      if (Array.isArray(obj) && obj.length) {
        return (
          <div className="flex flex-wrap gap-1">
            {obj.map((x, i) => (
              <span key={i} className="rounded-full bg-gray-100 border border-gray-200 px-2 py-0.5 text-xs">
                {String(x)}
              </span>
            ))}
          </div>
        );
      }
      if (obj && typeof obj === "object") {
        if (obj.note) return <span className="italic text-gray-800">{obj.note}</span>;
        if (obj.text) return <span className="text-gray-800">{obj.text}</span>;
      }
      // fallback: small code chip
      return (
        <code className="text-[12px] bg-gray-50 ring-1 ring-gray-200 rounded px-2 py-1 block max-w-[36ch] truncate">
          {it.selectedOptionsJson}
        </code>
      );
    } catch {
      return (
        <code className="text-[12px] bg-gray-50 ring-1 ring-gray-200 rounded px-2 py-1 block max-w-[36ch] truncate">
          {it.selectedOptionsJson}
        </code>
      );
    }
  }

  return <span className="text-gray-400">—</span>;
}

/* ---------- Page ---------- */

export default function CheckRunDetailsPage() {
  const { id } = useParams();
  const nav = useNavigate();

  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const data = await getChecklistRun(Number(id));
        if (alive) setRun(data);
      } catch (e) {
        console.error(e);
        if (alive) setErr("Failed to load this run.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const items = useMemo(
    () => (run?.items || []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [run]
  );

  const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-[var(--muted)]">Run #{run?.id ?? id}</div>
          <h1 className="text-2xl font-bold tracking-tight">{run?.name ?? "Checklist Run"}</h1>
        </div>

        <div className="flex items-center gap-2">
          {run && <StatusBadge status={run.status} />}
          <button
            onClick={() => nav("/checks/recent")}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to list
          </button>
        </div>
      </div>

      {/* Meta strip */}
      <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm p-4 md:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <TinyMeta label="Company ID">{run?.companyId ?? "—"}</TinyMeta>
          <TinyMeta label="Template ID">{run?.templateId ?? "—"}</TinyMeta>
          <TinyMeta label="Started">{fmt(run?.startedAtUtc)}</TinyMeta>
          <TinyMeta label="Submitted">{fmt(run?.submittedAtUtc)}</TinyMeta>
        </div>
      </section>

      {/* Error / Loading */}
      {err && (
        <div className="rounded-xl ring-1 ring-rose-200 bg-rose-50 px-3 py-2 text-rose-700 shadow-sm">
          {err}
        </div>
      )}
      {loading && !err && (
        <div className="rounded-2xl bg-white ring-1 ring-black/5 shadow-sm px-4 py-6">Loading…</div>
      )}

      {/* ---- Summary: compliance % + list of non-compliances ---- */}
      {!loading && !err && run && (
        <>
          {typeof run?.compliancePercent === "number" && (
            <div className="flex items-center gap-3">
              <div className="relative h-2 w-56 rounded-full bg-gray-200">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-emerald-500"
                  style={{ width: `${run.compliancePercent}%` }}
                />
              </div>
              <span className="text-sm font-medium">{run.compliancePercent}% compliant</span>
            </div>
          )}

          {Array.isArray(run?.nonCompliances) && run.nonCompliances.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
              <div className="text-sm font-medium text-rose-800 mb-2">Non-compliances</div>
              <ul className="space-y-2 text-sm text-rose-900">
                {run.nonCompliances.map((n, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="min-w-5 text-xs text-rose-700">#{n.order}</span>
                    <div>
                      <div className="font-medium">{n.text}</div>
                      {n.noteOrJson && (
                        <div className="text-xs opacity-90">{parseNote(n.noteOrJson)}</div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* Items table */}
      {!loading && !err && (
        <section className="rounded-2xl bg-white ring-1 ring-black/5 shadow-sm overflow-hidden">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left bg-white">
                <th className="px-3 py-2 border-b w-16">Order</th>
                <th className="px-3 py-2 border-b">Question</th>
                <th className="px-3 py-2 border-b w-[40%]">Value</th>
                <th className="px-3 py-2 border-b w-28">Compliant</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={it.id} className={i % 2 ? "bg-black/[0.02]" : ""}>
                  <td className="px-3 py-2 border-b text-gray-500">{it.order ?? i + 1}</td>
                  <td className="px-3 py-2 border-b">
                    <div className="font-medium">{it.text}</div>
                  </td>
                  <td className="px-3 py-2 border-b">
                    <ValueCell it={it} />
                  </td>
                  <td className="px-3 py-2 border-b">
                    <BoolPill value={it.isCompliant ?? true} />
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-gray-500">
                    No items.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {/* Quick links row (optional) */}
      {run?.templateId && (
        <div className="flex gap-2">
          <Link
            to={`/templates/${run.templateId}/edit`}
            className="rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
          >
            View template
          </Link>
        </div>
      )}
    </div>
  );
}
