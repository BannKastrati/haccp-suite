// src/components/HazardList.jsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import ExportIcons from "../ui/ExportButtons.jsx";

/* Helpers */
const Badge = ({ children, className = "" }) =>
  children ? (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs border ${className}`}>
      {children}
    </span>
  ) : null;

function contains(hay, needle) {
  if (!needle) return true;
  try { return String(hay || "").toLowerCase().includes(String(needle).toLowerCase()); }
  catch { return false; }
}

function riskBadgeClass(s) {
  if (s <= 6) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (s <= 12) return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-rose-50 text-rose-700 border-rose-200";
}

/* Soft dropdown për page-size */
function SoftSelect({ value, onChange, options, className = "", menuClassName = "" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        data-softselect-trigger
        className="inline-flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm
                   ring-1 ring-black/5 shadow-sm hover:bg-black/5 transition-colors min-w-[8rem]"
      >
        <span className="truncate">
          {options.find(o => String(o.id) === String(value))?.label ?? options?.[0]?.label ?? ""}
        </span>
        <span className={`text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>

      {open && (
        <div
          className={`absolute z-40 top-full mt-1 right-0 max-h-[60vh] overflow-auto rounded-xl bg-white
                      shadow-lg ring-1 ring-black/10 ${menuClassName}`}
        >
          {options.map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => { onChange(opt.id); setOpen(false); }}
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                String(value) === String(opt.id)
                  ? "bg-[var(--brand-50)] text-[var(--brand-700)]"
                  : "hover:bg-black/5"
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

export default function HazardList() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");

  const [confirm, setConfirm] = useState(null); // hazard për delete

  const canPrev = page > 1;
  const canNext = page * pageSize < total;

  async function load() {
    setLoading(true);
    setErr("");
    const q = encodeURIComponent(search || "");
    try {
      // 1) Provo endpoint-in e paginuar
      const res = await fetch(`/api/hazards?page=${page}&pageSize=${pageSize}&q=${q}`, {
        headers: { Accept: "application/json" },
      });

      if (res.ok) {
        const data = await res.json();
        const items = data.items ?? data.Items ?? (Array.isArray(data) ? data : []);
        const totalFromApi = data.total ?? data.Total;

        if (totalFromApi == null || items.length > pageSize) {
          const all = Array.isArray(data) ? data : items;
          const filtered = all.filter(
            (h) =>
              contains(h.name, search) ||
              contains(h.description, search) ||
              contains(h.type, search)
          );
          setTotal(filtered.length);
          const start = (page - 1) * pageSize;
          setRows(filtered.slice(start, start + pageSize));
        } else {
          setRows(items);
          setTotal(Number(totalFromApi));
        }
        return;
      }

      // 2) Fallback: GET /api/hazards dhe paginon në front-end
      const res2 = await fetch("/api/hazards", { headers: { Accept: "application/json" } });
      if (!res2.ok) throw new Error(await res2.text());
      const data2 = await res2.json();
      const all = Array.isArray(data2) ? data2 : (data2.items ?? data2.Items ?? []);
      const filtered = all.filter(
        (h) =>
          contains(h.name, search) ||
          contains(h.description, search) ||
          contains(h.type, search)
      );
      setTotal(filtered.length);
      const start = (page - 1) * pageSize;
      setRows(filtered.slice(start, start + pageSize));
    } catch (e) {
      console.error(e);
      setErr("Failed to load hazards.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, search]);

  async function onConfirmDelete() {
    if (!confirm) return;
    try {
      // provo plural pastaj singular
      let res = await fetch(`/api/hazards/${confirm.id}`, { method: "DELETE" });
      if (!res.ok) res = await fetch(`/api/hazard/${confirm.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      setConfirm(null);
      await load();
    } catch (e) {
      console.error(e);
      alert("Delete failed. See console for details.");
    }
  }

  const pageSizeOptions = [10, 20, 50].map(n => ({ id: String(n), label: `${n}/page` }));

  return (
    <div className="max-w-7xl">
      {/* Header i listës: Search + Page-size + Refresh + Export + Add Hazard */}
      <div className="mb-4 flex flex-wrap items-center gap-2 justify-end">
        <input
          value={search}
          onChange={(e) => { setPage(1); setSearch(e.target.value); }}
          placeholder="Search by name, type, or description…"
          className="w-72 rounded-xl bg-white px-3 py-2 text-sm
                     ring-1 ring-black/5 shadow-sm
                     focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
        />

        <SoftSelect
          value={String(pageSize)}
          onChange={(id) => { setPage(1); setPageSize(Number(id)); }}
          options={pageSizeOptions}
          menuClassName="min-w-[8rem]"
        />

        <button
          type="button"
          onClick={() => load()}
          className="rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10 shadow-sm hover:bg-black/5"
        >
          Refresh
        </button>

        {/* ⬇️ Export PDF & Excel – respekton filtrin `search` */}
        <ExportIcons
          basePath="/api/exports/hazards"
          filenameBase="Hazards"
          query={{ search }}
        />

        {/* ADD HAZARD − #247ba0 */}
        <Link
          to="/hazards/new"
          className="rounded-xl px-4 py-2 text-sm font-medium text-white shadow-sm"
          style={{ backgroundColor: "#247ba0" }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#1f6a8a")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#247ba0")}
        >
          + Add Hazard
        </Link>
      </div>

      {/* Error / Loading */}
      {err && (
        <div className="mb-4 rounded-xl ring-1 ring-rose-200 bg-rose-50 px-3 py-2 text-rose-700 shadow-sm">
          {err}
        </div>
      )}
      {loading && !err && (
        <div className="rounded-xl ring-1 ring-black/5 bg-white px-4 py-6 shadow-sm">
          Loading hazards…
        </div>
      )}

      {/* Lista */}
      {!loading && !err && rows.length > 0 && (
        <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(560px,1fr))]">
          {rows.map((h) => {
            const sev = Number(h.severity ?? 0);
            const lik = Number(h.likelihood ?? 0);
            const risk = sev && lik ? sev * lik : null;

            return (
              <li
                key={h.id}
                className="group relative rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-1">⚠️</span>
                  <div className="flex-1 md:pr-28">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-900 leading-tight break-words">
                        <Link to={`/hazards/${h.id}/edit`} className="hover:underline">
                          {h.name}
                        </Link>
                      </h3>
                      {risk !== null && (
                        <Badge className={riskBadgeClass(risk)}>Risk {risk}</Badge>
                      )}
                    </div>

                    {h.description && (
                      <p className="mt-1 text-sm italic text-gray-600">{h.description}</p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge className="bg-gray-100 text-gray-700 border-gray-200">
                        Type: {h.type ?? "—"}
                      </Badge>
                      {"severity" in h && (
                        <Badge className="bg-gray-100 text-gray-700 border-gray-200">
                          Severity: {h.severity}
                        </Badge>
                      )}
                      {"likelihood" in h && (
                        <Badge className="bg-gray-100 text-gray-700 border-gray-200">
                          Likelihood: {h.likelihood}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions (sipër djathtas) */}
                <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <Link
                    to={`/hazards/${h.id}/edit`}
                    title="Edit"
                    className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                  >
                    ✏️ Edit
                  </Link>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => setConfirm(h)}
                    className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    🗑 Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Pagination (poshtë vetëm Prev/Next + info) */}
      {!loading && !err && total > 0 && (
        <div className="flex items-center justify-between mt-6">
          <div className="text-sm text-gray-600">
            Page <strong>{page}</strong> • {rows.length} / {total} items
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={!canPrev}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg ring-1 ring-black/10 bg-white shadow-sm
                         hover:bg-black/5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <button
              disabled={!canNext}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg ring-1 ring-black/10 bg-white shadow-sm
                         hover:bg-black/5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Confirm dialog për Delete */}
      <ConfirmDialog
        open={!!confirm}
        title="Delete this hazard?"
        description={
          confirm?.name
            ? `This will permanently remove "${confirm.name}".`
            : "This will permanently remove the selected hazard."
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={onConfirmDelete}
      />
    </div>
  );
}
