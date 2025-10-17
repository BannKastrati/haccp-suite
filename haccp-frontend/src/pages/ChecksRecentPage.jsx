// src/pages/ChecksRecentPage.jsx
import { Link, useSearchParams } from "react-router-dom";
import React, { useEffect, useRef, useState, useMemo } from "react";
import { getChecklistRunsPaged } from "../services/checksService.js";
import { ChevronDown } from "lucide-react";

/* ---------------- UI helpers ---------------- */

function StatusBadge({ status }) {
  const isCompleted = String(status).toLowerCase() === "completed";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs border ${
        isCompleted
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-amber-50 text-amber-700 border-amber-200"
      }`}
    >
      {status}
    </span>
  );
}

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

// Soft dropdown
function SoftSelect({ value, onChange, options, className = "", menuClassName = "" }) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef(null);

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
    options.find((o) => String(o.id) === String(value))?.label ?? options[0]?.label ?? "";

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

/* ------------------------------------------------------------------------ */

export default function ChecksRecentPage() {
  const [params, setParams] = useSearchParams();

  // data
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);

  // query & ui
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // company filter (visible only to verifier/admin)
  const [companyId, setCompanyId] = useState("");
  const [companies, setCompanies] = useState([{ id: "", label: "All companies" }]);

  // role check
  const rolesLower = useMemo(() => {
    try {
      const me = JSON.parse(localStorage.getItem("me") || "{}");
      if (Array.isArray(me.roles) && me.roles.length) return me.roles.map((r) => String(r).toLowerCase());
      if (typeof me.roleLevel === "number") {
        return [me.roleLevel === 2 ? "admin" : me.roleLevel === 1 ? "verifier" : "operator"];
      }
    } catch {}
    return [];
  }, []);
  const canPickCompany = rolesLower.includes("verifier") || rolesLower.includes("admin");

  // read companyId from URL at mount
  useEffect(() => {
    const cid = params.get("companyId") || "";
    if (cid) setCompanyId(cid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // load companies (only for verifier/admin)
  useEffect(() => {
    if (!canPickCompany) return;

    const API_BASE = import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api";
    function token() {
      try {
        const me = JSON.parse(localStorage.getItem("me") || "{}");
        return me?.jwt || me?.token || localStorage.getItem("token") || localStorage.getItem("jwt") || "";
      } catch { return ""; }
    }

    (async () => {
      try {
        const url = new URL(`${API_BASE}/companies`);
        url.searchParams.set("page", "1");
        url.searchParams.set("pageSize", "200");
        const res = await fetch(url.toString(), { headers: token() ? { Authorization: `Bearer ${token()}` } : {} });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        const items = data.items || data.Items || [];
        const opts = [{ id: "", label: "All companies" }].concat(
          items.map((c) => ({ id: String(c.id ?? c.Id), label: c.name ?? c.Name ?? `Company #${c.id}` }))
        );
        setCompanies(opts);
      } catch {
        // nëse dështon, lë vetëm "All companies"
        setCompanies([{ id: "", label: "All companies" }]);
      }
    })();
  }, [canPickCompany]);

  // page-size options
  const pageSizeOptions = [10, 20, 50].map((n) => ({ id: String(n), label: `${n}/page` }));

  const canPrev = page > 1;
  const canNext = page * pageSize < total;

  async function load() {
    try {
      setLoading(true);
      setErr("");
      const res = await getChecklistRunsPaged({
        page,
        pageSize,
        companyId: companyId ? Number(companyId) : undefined,
      });
      const items = res.items ?? res.Items ?? [];
      const count = res.total ?? res.Total ?? items.length;
      setRows(items);
      setTotal(count);
    } catch (e) {
      console.error(e);
      setErr("Failed to load checks.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, pageSize, companyId]);

  // filter klientik për search (templateName)
  const visible = useMemo(() => {
    if (!search.trim()) return rows;
    const s = search.trim().toLowerCase();
    return rows.filter((r) => (r.templateName || "").toLowerCase().includes(s));
  }, [rows, search]);

  const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : "-");

  // change company -> update query param
  function onCompanyChange(id) {
    setCompanyId(id);
    setPage(1);
    const next = new URLSearchParams(params);
    if (id) next.set("companyId", id);
    else next.delete("companyId");
    setParams(next, { replace: true });
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header & actions */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold">Recent Checks</h2>
          <p className="text-sm text-gray-500">
            {loading ? "Loading…" : total ? `${visible.length} shown • ${total} total` : "No data"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by template…"
            className="w-72 rounded-xl bg-white px-3 py-2 text-sm
                       ring-1 ring-black/5 shadow-sm
                       focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
          />

          {canPickCompany && (
            <SoftSelect
              value={String(companyId)}
              onChange={onCompanyChange}
              options={companies}
              className="w-64"
              menuClassName="min-w-[16rem]"
            />
          )}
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
          Loading checks…
        </div>
      )}

      {/* Empty state */}
      {!loading && !err && total === 0 && <p className="text-gray-500 italic">No recent runs.</p>}

      {/* TABLE */}
      {!loading && !err && visible.length > 0 && (
        <section className="rounded-2xl bg-white ring-1 ring-black/5 shadow-sm overflow-hidden">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left bg-white">
                <th className="px-3 py-2 border-b w-20">ID</th>
                <th className="px-3 py-2 border-b">Template</th>
                <th className="px-3 py-2 border-b w-32">Status</th>
                <th className="px-3 py-2 border-b w-56">Started</th>
                <th className="px-3 py-2 border-b w-56">Completed</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-black/5">
                  <td className="px-3 py-2 border-b">{r.id}</td>
                  <td className="px-3 py-2 border-b">
                    <Link to={`/checks/${r.id}`} className="hover:underline">
                      <Highlight text={r.templateName || `Run #${r.id}`} term={search} />
                    </Link>
                  </td>
                  <td className="px-3 py-2 border-b"><StatusBadge status={r.status} /></td>
                  <td className="px-3 py-2 border-b">{fmt(r.startedOn)}</td>
                  <td className="px-3 py-2 border-b">{fmt(r.completedOn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Pagination */}
      {!loading && !err && total > 0 && (
        <div className="flex items-center justify-between mt-6">
          <div className="text-sm text-gray-600">
            Page <strong>{page}</strong> • {visible.length} / {total} items
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg ring-1 ring-black/10 bg-white shadow-sm
                         hover:bg-black/5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <button
              disabled={page * pageSize >= total}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg ring-1 ring-black/10 bg-white shadow-sm
                         hover:bg-black/5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>

            <SoftSelect
              value={String(pageSize)}
              onChange={(id) => { setPage(1); setPageSize(Number(id)); }}
              options={pageSizeOptions}
              menuClassName="min-w-[8rem]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
