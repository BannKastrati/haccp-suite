import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";

/* ---- helpers ---- */
const Pill = ({ children, className = "" }) =>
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

/* Soft dropdown – njësoj si faqet e tjera */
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
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${String(value) === String(opt.id)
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

/* ---- page ---- */
export default function CcpsListPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");

  const [confirm, setConfirm] = useState(null); // ccp për delete

  const canPrev = page > 1;
  const canNext = page * pageSize < total;

  const j = (url) => fetch(url, { headers: { Accept: "application/json" } });
  const toArray = (d) =>
    Array.isArray(d)
      ? d
      : d.items ?? d.Items ?? d.data ?? d.Data ?? d.results ?? d.Results ?? [];

  async function load() {
    setLoading(true);
    setErr("");
    const q = encodeURIComponent(search || "");

    const toArray = (d) =>
      Array.isArray(d)
        ? d
        : d?.items ?? d?.Items ?? d?.data ?? d?.Data ?? d?.results ?? d?.Results ?? [];

    const matches = (c) =>
      (c?.name ?? "").toLowerCase().includes((search || "").toLowerCase()) ||
      (c?.title ?? "").toLowerCase().includes((search || "").toLowerCase()) ||
      (c?.hazardName ?? "").toLowerCase().includes((search || "").toLowerCase()) ||
      (c?.hazard?.name ?? "").toLowerCase().includes((search || "").toLowerCase()) ||
      (c?.description ?? "").toLowerCase().includes((search || "").toLowerCase()) ||
      (c?.criticalLimit ?? "").toLowerCase().includes((search || "").toLowerCase());

    const fetchJson = async (url) => {
      const r = await fetch(url, { headers: { Accept: "application/json" } });
      if (!r.ok) return { ok: false, status: r.status, text: await r.text() };
      const text = await r.text();
      const data = text ? JSON.parse(text) : null;
      return { ok: true, data };
    };

    try {
      // Paged (vetëm plural)
      const r = await fetchJson(`/api/ccps?page=${page}&pageSize=${pageSize}&q=${q}`);
      if (r.ok) {
        const d = r.data ?? {};
        const items = toArray(d);
        const totalFromApi = d?.total ?? d?.Total;

        if (totalFromApi == null || items.length > pageSize) {
          const filtered = items.filter(matches);
          setTotal(filtered.length);
          const start = (page - 1) * pageSize;
          setRows(filtered.slice(start, start + pageSize));
        } else {
          setRows(items);
          setTotal(Number(totalFromApi));
        }
        return;
      }

      // Fallback: listë e plotë (vetëm plural)
      const r2 = await fetchJson(`/api/ccps`);
      if (!r2.ok) throw new Error(r2.text || "Failed to load CCPs.");

      const all = toArray(r2.data);
      const filtered = all.filter(matches);
      setTotal(filtered.length);
      const start = (page - 1) * pageSize;
      setRows(filtered.slice(start, start + pageSize));
    } catch (e) {
      console.error(e);
      setErr("Failed to load CCPs.");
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
      const r = await fetch(`/api/ccps/${confirm.id}`, { method: "DELETE" });
      if (!r.ok) throw new Error(await r.text());
      setConfirm(null);
      await load();
    } catch (e) {
      console.error(e);
      alert("Delete failed. See console for details.");
    }
  }


  const pageSizeOptions = [10, 20, 50].map(n => ({ id: String(n), label: `${n}/page` }));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header + controls + ADD CCP */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold -mt-1">CCPs</h2>
          <p className="text-sm text-gray-500">
            {loading ? "Loading…" : total ? `${rows.length} shown • ${total} CCPs` : "No data"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            placeholder="Search CCPs…"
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

          {/* ADD CCP − #247ba0 */}
          <Link
            to="/ccp/new"
            className="rounded-xl px-4 py-2 text-sm font-medium text-white shadow-sm"
            style={{ backgroundColor: "#247ba0" }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#1f6a8a")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#247ba0")}
          >
            + Add CCP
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
        <div className="rounded-xl ring-1 ring-black/5 bg-white px-4 py-6 shadow-sm">Loading CCPs…</div>
      )}

      {/* List */}
      {!loading && !err && rows.length > 0 && (
        <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(560px,1fr))]">
          {rows.map((c) => (
            <li
              key={c.id}
              className="group relative rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl mt-1">🧪</span>
                <div className="flex-1 md:pr-28">
                  <h4 className="text-lg font-semibold leading-tight break-words">
                    <Link to={`/ccp/${c.id}`} className="hover:underline">
                      {c.name || c.title}
                    </Link>
                  </h4>

                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Pill className="bg-indigo-50 text-indigo-700 border-indigo-200">
                      Hazard: {c.hazardName ?? c?.hazard?.name ?? "—"}
                    </Pill>
                    {c.criticalLimit && (
                      <Pill className="bg-blue-50 text-blue-700 border-blue-200">
                        Critical limit: {c.criticalLimit}
                      </Pill>
                    )}
                  </div>

                  {c.description && (
                    <p className="mt-2 text-sm text-gray-700">{c.description}</p>
                  )}
                </div>
              </div>

              {/* Actions sipër djathtas */}
              <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                <Link
                  to={`/ccp/${c.id}/edit`}
                  title="Edit"
                  className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  ✏️ Edit
                </Link>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => setConfirm(c)}
                  className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  🗑 Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Pagination poshtë */}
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
        title="Delete this CCP?"
        description={
          confirm?.name || confirm?.title
            ? `This will permanently remove "${confirm.name || confirm.title}".`
            : "This will permanently remove the selected CCP."
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={onConfirmDelete}
      />
    </div>
  );
}
