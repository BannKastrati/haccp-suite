// src/pages/CompaniesListPage.jsx
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import {
  getCompaniesPaged,
  getCompanyTypes,
  deleteCompany,
} from "../services/companyService.js";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import Button from "../ui/Button.jsx";

/* -------------------- UI helpers -------------------- */
const Badge = ({ children }) =>
  children ? (
    <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 border border-gray-200">
      {children}
    </span>
  ) : null;

// Highlight occurrences of `term` inside `text` (case-insensitive)
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function Highlight({ text, term }) {
  if (!term || !text) return <>{text}</>;
  const re = new RegExp(escapeRegExp(term), "ig");
  const parts = String(text).split(re);
  const matches = String(text).match(re) || [];

  const out = [];
  for (let i = 0; i < parts.length; i++) {
    out.push(<span key={`p${i}`}>{parts[i]}</span>);
    if (i < matches.length) {
      out.push(
        <mark key={`m${i}`} className="bg-yellow-200 px-0.5 rounded">
          {matches[i]}
        </mark>
      );
    }
  }
  return <>{out}</>;
}

/* ----------- Soft, borderless dropdown (dashboard-style) ----------- */
function SoftSelect({
  value,
  onChange,
  options,            // [{ id: string, label: string }]
  className = "",
  menuClassName = "", // e.g. "min-w-[11rem]"
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef(null);

  // Close on outside click / page scroll / resize
  useEffect(() => {
    function onDocDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function onWinScroll() { setOpen(false); }
    function onResize() { setOpen(false); }

    document.addEventListener("mousedown", onDocDown);
    window.addEventListener("scroll", onWinScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      window.removeEventListener("scroll", onWinScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Decide whether to drop up or down when opening
  useEffect(() => {
    if (open && rootRef.current) {
      const btn = rootRef.current.querySelector('button[data-softselect-trigger]');
      const rect = btn?.getBoundingClientRect();
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        setDropUp(spaceBelow < 240); // flip if not enough space for menu
      }
    }
  }, [open]);

  const current =
    options.find((o) => String(o.id) === String(value))?.label ??
    options[0]?.label ??
    "";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        data-softselect-trigger
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm
                   ring-1 ring-black/5 shadow-sm hover:bg-black/5 transition-colors"
      >
        <span className="truncate">{current}</span>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute z-40 ${dropUp ? "bottom-full mb-1" : "top-full mt-1"} right-0
                      overflow-auto rounded-xl bg-white shadow-lg ring-1 ring-black/10
                      max-h-[60vh] ${menuClassName}`}
        >
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                onChange(opt.id);
                setOpen(false);
              }}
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
/* ---------------------------------------------------- */

export default function CompaniesListPage() {
  // data & query state
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [typeId, setTypeId] = useState("");

  // ui state
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(null); // company to delete

  // load company types once
  useEffect(() => {
    getCompanyTypes()
      .then(setTypes)
      .catch((e) => {
        console.error(e);
        // non-blocking
      });
  }, []);

  // load companies whenever query changes
  async function load() {
    try {
      setLoading(true);
      setErr("");
      const res = await getCompaniesPaged({ page, pageSize, search, typeId });
      const items = res.items ?? res.Items ?? [];
      const count =
        res.total ?? res.totalCount ?? res.Total ?? res.TotalCount ?? items.length;
      setRows(items);
      setTotal(count);
    } catch (e) {
      console.error(e);
      setErr("Failed to load companies.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, search, typeId]);

  async function onConfirmDelete() {
    if (!confirm) return;
    try {
      await deleteCompany(confirm.id);
      setConfirm(null);
      await load();
    } catch (e) {
      console.error(e);
      alert("Delete failed. See console for details.");
    }
  }

  // helpers
  const canPrev = page > 1;
  const canNext = page * pageSize < total;

  // Build options for the two soft selects
  const typeOptions = [{ id: "", label: "All types" }].concat(
    (types || []).map((t) => ({ id: String(t.id), label: t.name }))
  );
  const pageSizeOptions = [10, 20, 50].map((n) => ({ id: String(n), label: `${n}/page` }));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header & actions */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold">Companies</h2>
          <p className="text-sm text-gray-500">
            {loading ? "Loading…" : total ? `${rows.length} shown • ${total} total` : "No data"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by name, type, description…"
            className="w-72 rounded-xl bg-white px-3 py-2 text-sm
                       ring-1 ring-black/5 shadow-sm
                       focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
          />

          {/* Type filter — soft, borderless dropdown */}
          <SoftSelect
            value={String(typeId)}
            onChange={(id) => {
              setPage(1);
              setTypeId(id);
            }}
            options={typeOptions}
            className=""
            menuClassName="min-w-[11rem]"
          />

          {/* + Add Company button (primary = #247ba0) */}
          <Button as={Link} to="/companies/new" variant="primary">
            + Add Company
          </Button>
        </div>
      </div>

      {/* Error / Loading */}
      {err && (
        <div className="mb-4 rounded-xl ring-1 ring-rose-200 bg-rose-50 px-3 py-2 text-rose-700 shadow-sm">
          {err}
        </div>
      )}
      {loading && !err && (
        <div className="rounded-xl ring-1 ring-black/5 bg-white px-4 py-6 shadow-sm">
          Loading companies…
        </div>
      )}

      {/* Empty state */}
      {!loading && !err && total === 0 && (
        <p className="text-gray-500 italic">No companies found.</p>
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
                <span className="text-[var(--brand-600)] text-2xl leading-none mt-1">🏭</span>

                <div className="flex-1 md:pr-14">
                  {/* Title row — Type inline by default; hidden while hovering to reveal actions cleanly */}
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-gray-900 leading-tight break-words">
                      <Link to={`/companies/${c.id}`} className="hover:underline">
                        <Highlight text={c.name} term={search} />
                      </Link>
                    </h3>

                    <span className="group-hover:hidden">
                      <Badge>
                        Type:{" "}
                        <Highlight
                          text={c.companyTypeName ?? c.companyType?.name ?? "—"}
                          term={search}
                        />
                      </Badge>
                    </span>
                  </div>

                  {c.description && (
                    <p className="mt-1 text-sm italic text-gray-600">
                      <Highlight text={c.description} term={search} />
                    </p>
                  )}
                </div>
              </div>

              {/* Actions (IDENTIK me Hazards) */}
              <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                <Link
                  to={`/companies/${c.id}/edit`}
                  title="Edit"
                  className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  ✏️ Edit
                </Link>
                <button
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

      {/* Pagination */}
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

            {/* Page-size — soft, borderless dropdown aligned right; will drop-up if near bottom */}
            <SoftSelect
              value={String(pageSize)}
              onChange={(id) => {
                setPage(1);
                setPageSize(Number(id));
              }}
              options={pageSizeOptions}
              menuClassName="min-w-[8rem]"
            />
          </div>
        </div>
      )}

      {/* Confirm dialog */}
      <ConfirmDialog
        open={!!confirm}
        title="Delete this company?"
        description={
          confirm?.name
            ? `This will permanently remove "${confirm.name}".`
            : "This will permanently remove the selected company."
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={onConfirmDelete}
      />
    </div>
  );
}
