// src/pages/InventoryListPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/authService.js";
import { Pencil, Trash2, Plus, Search, ArrowUpDown, ChevronDown } from "lucide-react";
import { useToast } from "../ui/Toaster.jsx";
import ExportButtons from "../ui/ExportButtons";

/* ---------- helpers ---------- */

async function fetchJson(url, options) {
  const res = await apiFetch(url, options);
  if (!res) return null;
  if (typeof res.json === "function") {
    try { return await res.json(); } catch { return null; }
  }
  return res;
}

function parseDate(d) { if (!d) return null; const t = new Date(d); return isNaN(t) ? null : t; }
function daysUntil(date) {
  if (!date) return null;
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(date); b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 86400000);
}
function statusOf(item) {
  const dt = parseDate(item.expirationDate ?? item.expiresOnUtc);
  if (!dt) return { key: "unknown", label: "No Expiration", cls: "bg-gray-100 text-gray-700" };
  const d = daysUntil(dt);
  if (d < 0) return { key: "expired", label: "Expired", cls: "bg-red-50 text-red-700" };
  if (d <= 30) return { key: "soon", label: `Expiring ≤30d (${d}d)`, cls: "bg-amber-50 text-amber-700" };
  return { key: "ok", label: `OK (${d}d)`, cls: "bg-emerald-50 text-emerald-700" };
}

/* ---------- custom dropdown (dashboard style) ---------- */

const STATUS_OPTIONS = [
  { id: "all", label: "All statuses" },
  { id: "expired", label: "Expired" },
  { id: "soon", label: "Expiring ≤30d" },
  { id: "ok", label: "OK" },
  { id: "unknown", label: "No Expiration" },
];

function StatusSelect({ value, onChange }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);

  React.useEffect(() => {
    function onDocClick(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const current = STATUS_OPTIONS.find(o => o.id === value)?.label ?? "All statuses";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--card)] px-3 py-2 text-sm
                   ring-1 ring-black/5 shadow-sm hover:bg-[var(--brand-50)]/40 transition-colors"
      >
        <span>{current}</span>
        <ChevronDown className={`w-4 h-4 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-44 overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/10">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => { onChange(opt.id); setOpen(false); }}
              className={`w-full text-left px-3 py-2 text-sm transition-colors
                          ${value === opt.id
                  ? "bg-[var(--brand-50)] text-[var(--brand-700)]"
                  : "text-[var(--text)] hover:bg-black/5"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- page ---------- */

export default function InventoryListPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");     // all|expired|soon|ok|unknown
  const [location, setLocation] = useState("");
  const [sortKey, setSortKey] = useState("name");  // name|batch|qty|exp|loc|status
  const [sortDir, setSortDir] = useState("asc");   // asc|desc

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const data = await fetchJson("/inventory");
        const list =
          Array.isArray(data) ? data :
            Array.isArray(data?.items) ? data.items :
              Array.isArray(data?.data) ? data.data : [];
        if (!cancelled) setItems(list);
      } catch (e) {
        if (!cancelled) setErr("Failed to load inventory items");
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const qn = q.trim().toLowerCase();
    return items.filter(it => {
      const st = statusOf(it).key;
      const matchesQ =
        !qn ||
        (it.productName?.toLowerCase().includes(qn)) ||
        (it.itemName?.toLowerCase().includes(qn)) ||
        (it.name?.toLowerCase().includes(qn)) ||
        (it.batchNumber?.toLowerCase().includes(qn)) ||
        (it.lotCode?.toLowerCase().includes(qn)) ||
        (it.location?.toLowerCase().includes(qn));
      const matchesStatus = status === "all" ? true : st === status;
      const matchesLoc = !location.trim() || (it.location ?? "").toLowerCase().includes(location.toLowerCase());
      return matchesQ && matchesStatus && matchesLoc;
    });
  }, [items, q, status, location]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const dir = sortDir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      const sa = statusOf(a), sb = statusOf(b);
      const nameA = a.productName ?? a.itemName ?? a.name ?? "";
      const nameB = b.productName ?? b.itemName ?? b.name ?? "";
      const batchA = a.batchNumber ?? a.lotCode ?? a.batchCode ?? "";
      const batchB = b.batchNumber ?? b.lotCode ?? b.batchCode ?? "";
      const qtyA = a.quantity ?? a.qty ?? 0;
      const qtyB = b.quantity ?? b.qty ?? 0;
      const expA = parseDate(a.expirationDate ?? a.expiresOnUtc)?.getTime() ?? 0;
      const expB = parseDate(b.expirationDate ?? b.expiresOnUtc)?.getTime() ?? 0;
      const locA = (a.location ?? "").toLowerCase();
      const locB = (b.location ?? "").toLowerCase();

      let cmp = 0;
      if (sortKey === "name") cmp = nameA.localeCompare(nameB);
      else if (sortKey === "batch") cmp = batchA.localeCompare(batchB);
      else if (sortKey === "qty") cmp = qtyA - qtyB;
      else if (sortKey === "exp") cmp = expA - expB;
      else if (sortKey === "loc") cmp = locA.localeCompare(locB);
      else if (sortKey === "status") cmp = sa.key.localeCompare(sb.key);
      return cmp * dir;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this inventory item?")) return;
    try {
      await apiFetch(`/inventory/${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast.success("Inventory item deleted");
    } catch {
      toast.error("Failed to delete inventory item");
    }
  };

  if (loading) return <div className="p-6 text-sm text-[var(--muted)]">Loading…</div>;
  if (err) return <div className="p-6 text-red-600">{err}</div>;

  const thBtn = (label, key, className = "") => (
    <button
      onClick={() => handleSort(key)}
      className={`inline-flex items-center gap-1 hover:underline ${className}`}
      title="Sort"
    >
      {label}
      <ArrowUpDown className="w-4 h-4" />
    </button>
  );

  return (
    <div className="space-y-4 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight">Inventory</h1>
          <span className="inline-flex items-center justify-center text-xs px-2 py-0.5 rounded-full bg-[var(--brand-50)] text-[var(--brand-700)]">
            {sorted.length}
          </span>
        </div>

        {/* Right actions: Export + Add Item */}
        <div className="flex items-center gap-2">
          <ExportButtons
            basePath="/api/exports/inventory"
            filenameBase="Inventory"
            query={{ search: q, status, location }}
            // labels={{ pdf: "Download PDF", xlsx: "Download Excel" }} // i18n opsional
          />
          <Link
            to="/inventory/new"
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-white shadow
               bg-[#247ba0] hover:bg-[#1e6a89] focus:outline-none focus:ring-2 focus:ring-[#70aac2]"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </Link>
        </div>
      </div>

      {/* toolbar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, batch, location…"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm focus:outline-none"
          />
        </div>
        <StatusSelect value={status} onChange={setStatus} />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Filter by location"
          className="rounded-xl bg-[var(--card)] px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm"
        />
      </div>

      {/* table */}
      <div className="overflow-x-auto rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[var(--card)]">
            <tr className="text-left text-[var(--muted)] border-b">
              <th className="py-2 px-3">{thBtn("Item", "name")}</th>
              <th className="py-2 px-3 hidden md:table-cell">{thBtn("Batch/Lot", "batch")}</th>
              <th className="py-2 px-3">{thBtn("Qty", "qty")}</th>
              <th className="py-2 px-3 hidden lg:table-cell">{thBtn("Location", "loc")}</th>
              <th className="py-2 px-3">{thBtn("Expiration", "exp")}</th>
              <th className="py-2 px-3 hidden md:table-cell">{thBtn("Status", "status")}</th>
              <th className="py-2 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((it) => {
              const st = statusOf(it);
              const exp = it.expirationDate ?? it.expiresOnUtc;

              return (
                <tr key={it.id} className="border-b last:border-none hover:bg-black/5">
                  <td className="py-2 px-3">
                    <div className="font-medium truncate">
                      {it.productName ?? it.itemName ?? it.name ?? "—"}
                    </div>
                    <div className="text-xs text-[var(--muted)] md:hidden">
                      {(it.batchNumber ?? it.lotCode ?? it.batchCode ?? "—") + " • " + (it.location ?? "—")}
                    </div>
                  </td>
                  <td className="py-2 px-3 hidden md:table-cell">
                    {it.batchNumber ?? it.lotCode ?? it.batchCode ?? "—"}
                  </td>
                  <td className="py-2 px-3">{it.quantity ?? it.qty ?? 0}</td>
                  <td className="py-2 px-3 hidden lg:table-cell">{it.location ?? "—"}</td>
                  <td className="py-2 px-3">{exp ? new Date(exp).toLocaleDateString() : "—"}</td>
                  <td className="py-2 px-3 hidden md:table-cell">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${st.cls}`}>
                      {st.label}
                    </span>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/inventory/${it.id}/edit`}
                        title="Edit"
                        className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        ✏️ Edit
                      </Link>

                      <button
                        type="button"
                        title="Delete"
                        onClick={() => handleDelete(it.id)}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                      >
                        🗑 Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 px-3 text-center text-[var(--muted)]">
                  No inventory items found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
