// src/pages/SuppliersListPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { apiFetch } from "../services/authService.js";
import { useToast } from "../ui/Toaster.jsx";
import ExportButtons from "../ui/ExportButtons";

/* ---------------- Small UI helpers ---------------- */
function StatusBadge({ status }) {
  const s = String(status || "").toLowerCase();
  let cls = "inline-flex items-center rounded-full px-2 py-0.5 text-xs border ";
  if (s === "approved") cls += "bg-emerald-50 text-emerald-700 border-emerald-200";
  else if (s === "rejected") cls += "bg-rose-50 text-rose-700 border-rose-200";
  else cls += "bg-amber-50 text-amber-700 border-amber-200";
  return <span className={cls}>{status || "Pending"}</span>;
}

function computeIsAdmin() {
  try {
    const me = JSON.parse(localStorage.getItem("me"));
    if (Array.isArray(me?.roles)) {
      return me.roles.map(String).map((r) => r.toLowerCase()).includes("admin");
    }
    if (typeof me?.roleLevel === "number") return me.roleLevel === 2;
  } catch {}
  return false;
}

/* -------- Soft, borderless dropdown (same as Companies) -------- */
function SoftSelect({
  value,
  onChange,
  options,            // [{ id, label }]
  className = "",
  menuClassName = "",
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = React.useRef(null);

  useEffect(() => {
    function onDocDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function onScroll() { setOpen(false); }
    function onResize() { setOpen(false); }
    document.addEventListener("mousedown", onDocDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (open && rootRef.current) {
      const btn = rootRef.current.querySelector('button[data-softselect-trigger]');
      const rect = btn?.getBoundingClientRect();
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        setDropUp(spaceBelow < 240);
      }
    }
  }, [open]);

  const current =
    options.find((o) => String(o.id) === String(value))?.label ??
    options[0]?.label ?? "";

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
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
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

/* ---------------- Page ---------------- */
export default function SuppliersListPage() {
  // search + data
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const pageSizeOptions = [10, 20, 50].map((n) => ({ id: String(n), label: `${n}/page` }));

  // role
  const isAdmin = useMemo(() => computeIsAdmin(), []);

  // toast after redirect (created supplier)
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  useEffect(() => {
    const t = location.state?.toast;
    if (t?.message) {
      (t.type === "error" ? toast.error : toast.success)(t.message);
      navigate(".", { replace: true, state: null });
    }
  }, [location.state, toast, navigate]);

  // load from API
  async function load(q = "") {
    try {
      setLoading(true);
      setErr("");
      const res = await apiFetch(`/suppliers${q ? `?search=${encodeURIComponent(q)}` : ""}`, {
        headers: { Accept: "application/json" },
      });
      if (!res?.ok) throw new Error(`HTTP ${res?.status}`);
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
      setPage(1); // reset to first page after every load/search
    } catch (e) {
      console.error(e);
      setErr("Failed to load suppliers.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // clamp page when rows or pageSize change
  useEffect(() => {
    const total = rows.length;
    const maxPage = Math.max(1, Math.ceil(total / pageSize));
    if (page > maxPage) setPage(maxPage);
  }, [rows, pageSize, page]);

  // compute paged slice
  const total = rows.length;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const paged = useMemo(() => rows.slice(start, end), [rows, start, end]);

  const canPrev = page > 1;
  const canNext = end < total;

  function onSubmit(e) {
    e.preventDefault();
    load(search.trim());
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Suppliers</h1>
          <p className="text-xs text-[var(--muted)]">
            {isAdmin ? "Admin can add; Verifier read-only" : "Read-only list (Admin & Verifier)"}
          </p>
        </div>

        {/* Right actions: Export + (optional) Add Supplier */}
        <div className="flex items-center gap-2">
          <ExportButtons
            basePath="/api/exports/suppliers"
            filenameBase="Suppliers"
            query={{ search }}
            // labels={{ pdf: "Download PDF", xlsx: "Download Excel" }} // i18n (opsionale)
          />
          {isAdmin && (
            <Link
              to="/suppliers/new"
              className="rounded-xl px-3 py-2 text-sm text-white bg-[var(--brand-600)] hover:bg-[var(--brand-700)]"
            >
              Add Supplier
            </Link>
          )}
        </div>
      </div>

      {/* Search */}
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          id="supplierSearch"
          name="q"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          className="w-64 rounded-xl px-3 py-2 text-sm ring-1 ring-black/10 outline-none"
          aria-label="Search suppliers"
          autoComplete="off"
        />
        <button
          type="submit"
          className="rounded-xl px-3 py-2 text-sm bg-[var(--brand-600)] text-white hover:bg-[var(--brand-700)]"
        >
          Search
        </button>
        <button
          type="button"
          onClick={() => {
            setSearch("");
            load("");
          }}
          className="rounded-xl px-3 py-2 text-sm bg-[var(--card)] ring-1 ring-black/10 hover:bg-black/5"
        >
          Clear
        </button>
      </form>

      {/* Table */}
      <div className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-4 text-sm text-[var(--muted)]">Loading…</div>
        ) : err ? (
          <div className="p-4 text-sm text-[var(--accent-attn)]">{err}</div>
        ) : total === 0 ? (
          <div className="p-4 text-sm text-[var(--muted)]">No suppliers found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)] border-b">
                <th className="py-2 px-3">Name</th>
                <th className="py-2 px-3">Contact</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Items</th>
                <th className="py-2 px-3 text-right">Docs</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((r) => (
                <tr key={r.id} className="border-b last:border-none">
                  <td className="py-2 px-3">
                    <Link to={`/suppliers/${r.id}`} className="text-[var(--brand-700)] hover:underline">
                      {r.name}
                    </Link>
                  </td>
                  <td className="py-2 px-3">{r.contactName ?? "—"}</td>
                  <td className="py-2 px-3">{r.email ?? "—"}</td>
                  <td className="py-2 px-3">
                    <StatusBadge status={r.approvalStatus} />
                  </td>
                  <td className="py-2 px-3 text-right">{r.itemsCount}</td>
                  <td className="py-2 px-3 text-right">{r.documentsCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!loading && !err && total > 0 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Page <strong>{page}</strong> • {paged.length} / {total} items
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
    </div>
  );
}
