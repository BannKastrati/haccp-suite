import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../ui/Toaster.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";

/* ---------- UI helpers (inline, pa varësi të tjera) ---------- */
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

function PrimaryButton({ children, className = "", style, ...rest }) {
  const base = { backgroundColor: "#247ba0" }; // ngjyra jote kryesore
  return (
    <button
      {...rest}
      className={`rounded-xl px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-60 ${className}`}
      style={{ ...base, ...style }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#1f6a8a")}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#247ba0")}
    >
      {children}
    </button>
  );
}

function SoftNumber({ value, onChange, min = 1, max = 31, className = "" }) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange?.(Number(e.target.value || 0))}
      className={`w-24 h-10 rounded-xl bg-white px-3 text-sm shadow-sm ring-1 ring-black/5
                  focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30 ${className}`}
    />
  );
}
/* ------------------------------------------------------------- */

export default function TemplatesListPage() {
  const toast = useToast();

  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [days, setDays] = useState(2);
  const [scheduling, setScheduling] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [confirm, setConfirm] = useState(null); // për delete dialog

  const fetchJson = async (url, init) => {
    const r = await fetch(url, { headers: { Accept: "application/json" }, ...init });
    if (!r.ok) throw new Error(await r.text());
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  };

  async function load() {
    setLoading(true);
    setErr("");
    try {
      // Controller-i yt: GET /api/tasks/templates
      const data = await fetchJson("/api/tasks/templates");
      const list = Array.isArray(data) ? data : (data?.items ?? data?.Items ?? []);
      setTemplates(list);
    } catch (e) {
      console.error(e);
      setErr("Failed to load templates.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function scheduleNext() {
    try {
      setScheduling(true);
      // Controller-i yt: POST /api/tasks/schedule?days=...
      await fetchJson(`/api/tasks/schedule?days=${days}`, { method: "POST" });
      toast.push({
        title: "Tasks scheduled",
        description: `Created tasks for next ${days} day(s).`,
        variant: "success",
      });
    } catch (e) {
      console.error(e);
      toast.push({
        title: "Scheduling failed",
        description: e?.message || "Could not schedule upcoming tasks.",
        variant: "error",
      });
    } finally {
      setScheduling(false);
    }
  }

  async function previewNext() {
    try {
      setPreviewLoading(true);
      // Controller-i yt: GET /api/tasks/schedule/preview?days=...
      const data = await fetchJson(`/api/tasks/schedule/preview?days=${days}`);
      const list = Array.isArray(data) ? data : (data?.items ?? data?.Items ?? []);
      setPreview(list);
    } catch (e) {
      console.error(e);
      setPreview(null);
      toast.push({
        title: "Preview failed",
        description: e?.message || "Could not load preview.",
        variant: "error",
      });
    } finally {
      setPreviewLoading(false);
    }
  }

  async function onConfirmDelete() {
    if (!confirm) return;
    try {
      // Controller-i yt: DELETE /api/tasks/templates/{id}
      const r = await fetch(`/api/tasks/templates/${confirm.id}`, { method: "DELETE" });
      if (!r.ok) throw new Error(await r.text());
      toast.push({
        title: "Template deleted",
        description: confirm?.name || confirm?.title || `#${confirm?.id}`,
        variant: "success",
      });
      setConfirm(null);
      await load();
    } catch (e) {
      console.error(e);
      toast.push({
        title: "Delete failed",
        description: e?.message || "Could not delete template.",
        variant: "error",
      });
    }
  }

  const pretty = (t) => ({
    name: t?.name || t?.title || "Untitled",
    freq: t?.frequencyName || t?.frequency || t?.freq,
    time: t?.time || t?.scheduledTime,
    role: t?.roleName || t?.role?.name || t?.role,
    active: (t?.active ?? t?.isActive ?? true) ? "true" : "false",
  });

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header + controls */}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h2 className="text-2xl font-bold">Task Templates</h2>

        <div className="flex items-center gap-2">
          <SoftNumber value={days} onChange={setDays} />
          <PrimaryButton onClick={scheduleNext} disabled={scheduling}>
            {scheduling ? "Scheduling…" : `Schedule next ${days} day(s)`}
          </PrimaryButton>
          <SoftButton onClick={previewNext}>
            {previewLoading ? "Loading…" : "Preview"}
          </SoftButton>
          <Link
            to="/templates/new"
            className="rounded-xl px-4 py-2 text-sm font-medium text-white shadow-sm"
            style={{ backgroundColor: "#247ba0" }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#1f6a8a")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#247ba0")}
          >
            + Add Template
          </Link>
        </div>
      </div>

      {/* Error / Loading */}
      {err && (
        <div className="mb-4 rounded-xl ring-1 ring-rose-200 bg-rose-50 px-3 py-2 text-rose-700 shadow-sm">
          {err}
        </div>
      )}
      {loading && !err && (
        <div className="rounded-xl ring-1 ring-black/5 bg-white px-4 py-6 shadow-sm">Loading…</div>
      )}

      {/* Lista e template-ve */}
      {!loading && !err && templates.length > 0 && (
        <ul className="grid gap-3">
          {templates.map((t) => {
            const p = pretty(t);
            return (
              <li
                key={t.id ?? p.name}
                className="group relative rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 hover:shadow-md transition"
              >
                {/* actions on hover (identike me Hazards/Companies) */}
                <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                  <Link
                    to={`/templates/${t.id}/edit`}
                    className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                    title="Edit"
                  >
                    ✏️ Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirm({ id: t.id, name: p.name })}
                    className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    title="Delete"
                  >
                    🗑 Delete
                  </button>
                </div>

                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 leading-tight truncate">
                    {p.name}
                  </h3>

                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {p.freq && (
                      <Pill className="bg-gray-100 text-gray-700 border-gray-200">
                        Freq: {p.freq}
                      </Pill>
                    )}
                    {p.time && (
                      <Pill className="bg-gray-100 text-gray-700 border-gray-200">
                        Time: {p.time}
                      </Pill>
                    )}
                    {p.role && (
                      <Pill className="bg-gray-100 text-gray-700 border-gray-200">
                        Role: {p.role}
                      </Pill>
                    )}
                    <Pill
                      className={
                        p.active === "true"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }
                    >
                      Active: {p.active}
                    </Pill>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !err && templates.length === 0 && (
        <p className="text-gray-500 italic">No templates.</p>
      )}

      {/* Preview panel (opsional) */}
      {preview && (
        <div className="mt-6 rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Preview for next {days} day(s)</h3>
            <SoftButton onClick={() => setPreview(null)}>Close</SoftButton>
          </div>
          {preview.length === 0 ? (
            <p className="text-gray-500 text-sm">No tasks would be created.</p>
          ) : (
            <ul className="grid gap-2">
              {preview.map((p, i) => (
                <li key={p.id ?? i} className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{p.title || p.name || "Task"}</span>
                  {p.date && (
                    <Pill className="bg-gray-100 text-gray-700 border-gray-200">
                      Date: {p.date}
                    </Pill>
                  )}
                  {p.time && (
                    <Pill className="bg-gray-100 text-gray-700 border-gray-200">
                      Time: {p.time}
                    </Pill>
                  )}
                  {p.roleName && (
                    <Pill className="bg-gray-100 text-gray-700 border-gray-200">
                      Role: {p.roleName}
                    </Pill>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Confirm dialog për fshirje */}
      <ConfirmDialog
        open={!!confirm}
        title="Delete this template?"
        description={
          confirm?.name
            ? `This will permanently remove "${confirm.name}".`
            : "This will permanently remove the selected template."
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={onConfirmDelete}
      />
    </div>
  );
}
