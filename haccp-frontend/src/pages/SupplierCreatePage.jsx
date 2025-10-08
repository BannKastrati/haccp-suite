// src/pages/SupplierCreatePage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, Info, Loader2, ChevronDown } from "lucide-react";
import { apiFetch } from "../services/authService.js";
import { useToast } from "../ui/Toaster.jsx";

/* ---------- helpers ---------- */

async function fetchJson(url, options) {
  const res = await apiFetch(url, options);
  if (!res) return null;
  if (typeof res.json === "function") {
    try { return await res.json(); } catch { return null; }
  }
  return res;
}

const emailOk = (s) =>
  !s || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim());

/** Toast compatibility wrapper (mbulon forma të ndryshme API-sh) */
function showToast(toast, type, message) {
  try {
    if (!toast) return;

    // 1) Disa toasters pranojnë thjesht një string:
    try { if (typeof toast === "function") { toast(message); return; } } catch {}

    // 2) Disa pranojnë (type, message):
    try { if (typeof toast === "function") { toast(type, message); return; } } catch {}

    // 3) Disa pranojnë një objekt me çelësa të ndryshëm
    const payload = {
      type,
      status: type,
      variant: type,
      title: type === "error" ? "Error" : "Success",
      description: message,
      message,
      text: message,
      content: message,
      label: message,
    };

    // function-style me objekt
    if (typeof toast === "function") { toast(payload); return; }

    // object-style me metoda
    if (typeof toast.push === "function") { toast.push(payload); return; }
    if (typeof toast.show === "function") { toast.show(payload); return; }
    if (toast[type] && typeof toast[type] === "function") { toast[type](message); return; }

    console.log(message); // fallback
  } catch {
    console.log(message);
  }
}

/* ----------- Soft, borderless dropdown (dashboard-style) ----------- */
function SoftSelect({
  value,
  onChange,
  options, // [{ id, label }]
  className = "",
  menuClassName = "",
  disabled = false,
  placeholder = "Select…",
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef(null);

  // Close on outside click / resize (jo më në scroll)
  useEffect(() => {
    function onDocDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function onResize() { setOpen(false); }
    document.addEventListener("mousedown", onDocDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Vendos “drop up” nëse s’ka hapësirë poshtë
  useEffect(() => {
    if (open && rootRef.current) {
      const btn = rootRef.current.querySelector('button[data-softselect-trigger]');
      const rect = btn?.getBoundingClientRect();
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        setDropUp(spaceBelow < 260);
      }
    }
  }, [open]);

  const current =
    options.find((o) => String(o.id) === String(value))?.label ??
    (placeholder || "");

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        data-softselect-trigger
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex w-full items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10 shadow-sm transition-colors ${
          disabled ? "opacity-60 cursor-not-allowed" : "hover:bg-black/5"
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={`truncate ${current === placeholder ? "text-gray-500" : ""}`}>
          {current}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && !disabled && (
        <div
          className={`absolute z-40 ${dropUp ? "bottom-full mb-1" : "top-full mt-1"} left-0 right-0
                      overflow-auto rounded-xl bg-white shadow-lg ring-1 ring-black/10
                      max-h-[70vh] ${menuClassName}`}
          role="listbox"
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
              role="option"
              aria-selected={String(value) === String(opt.id)}
            >
              {opt.label}
            </button>
          ))}
          {options.length === 0 && (
            <div className="px-3 py-2 text-sm text-gray-500">No options</div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- page ---------- */

export default function SupplierCreatePage() {
  const nav = useNavigate();
  const toast = useToast();

  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);

  const [form, setForm] = useState({
    companyId: "",
    name: "",
    contactName: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingCompanies(true);
        // përdor paged endpoint për të marrë shumë kompani
        const data = await fetchJson("/company/paged?page=1&pageSize=1000");
        const list = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
        if (!cancelled) {
          setCompanies(list);
          if (!form.companyId && list.length) {
            setForm((f) => ({ ...f, companyId: list[0].id }));
          }
        }
      } finally {
        if (!cancelled) setLoadingCompanies(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onChange = (name, val) => {
    setForm((f) => ({ ...f, [name]: val }));
    setErrors((e) => ({ ...e, [name]: null }));
  };

  const validate = () => {
    const e = {};
    if (!form.companyId) e.companyId = "Select a company";
    if (!form.name.trim()) e.name = "Required";
    if (!emailOk(form.email)) e.email = "Invalid email";
    return e;
  };

  const onReset = () => {
    setForm({
      companyId: companies[0]?.id ?? "",
      name: "",
      contactName: "",
      email: "",
      phone: "",
      address: "",
      notes: "",
    });
    setErrors({});
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    const payload = {
      companyId: Number(form.companyId),
      name: form.name.trim(),
      contactName: form.contactName?.trim() || null,
      email: form.email?.trim() || null,
      phone: form.phone?.trim() || null,
      address: form.address?.trim() || null,
      notes: form.notes?.trim() || null,
    };

    try {
      setSaving(true);
      const res = await apiFetch("/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res || res.ok === false) throw new Error("Save failed");
      showToast(toast, "success", "Supplier created");
      nav("/suppliers");
    } catch (err) {
      console.error(err);
      showToast(toast, "error", "Failed to create supplier");
      setSaving(false);
    }
  };

  const companyOptions = useMemo(
    () =>
      companies.map((c) => ({
        id: c.id,
        label: c.name ?? c.companyName ?? `Company #${c.id}`,
      })),
    [companies]
  );

  return (
    <div className="p-6 space-y-4">
      {/* top bar */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Add Supplier</h1>
        <Link to="/suppliers" className="text-sm text-[var(--brand-700)] hover:underline">
          Back to list
        </Link>
      </div>

      {/* card */}
      <form
        onSubmit={onSubmit}
        className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm overflow-hidden"
      >
        {/* header strip */}
        <div className="px-4 py-3 border-b bg-white/60">
          <div className="flex items-start gap-3">
            <div className="mt-0.5">
              <Building2 className="w-5 h-5 text-[var(--brand-600)]" />
            </div>
            <div>
              <div className="font-semibold">Create a new supplier</div>
              <div className="text-xs text-[var(--muted)]">
                Choose a company and enter supplier details. Fields marked
                <span className="mx-1 text-red-600">*</span> are required.
              </div>
            </div>
          </div>
        </div>

        {/* body */}
        <div className="p-4 space-y-4">
          {/* company + name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">
                Company <span className="text-red-600">*</span>
              </label>

              <SoftSelect
                value={String(form.companyId ?? "")}
                onChange={(id) => onChange("companyId", id)}
                options={companyOptions}
                disabled={loadingCompanies}
                placeholder={loadingCompanies ? "Loading companies…" : "Select a company"}
                className="mt-1"
              />
              {errors.companyId && (
                <div className="text-xs text-red-600 mt-1">{errors.companyId}</div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium">
                Supplier Name <span className="text-red-600">*</span>
              </label>
              <input
                value={form.name}
                onChange={(e) => onChange("name", e.target.value)}
                placeholder="e.g., SpiceCo Ltd"
                className={`mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none ${
                  errors.name ? "ring-red-300" : ""
                }`}
              />
              {errors.name && <div className="text-xs text-red-600 mt-1">{errors.name}</div>}
            </div>
          </div>

          {/* contact + email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Contact Name</label>
              <input
                value={form.contactName}
                onChange={(e) => onChange("contactName", e.target.value)}
                placeholder="e.g., Mira K."
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => onChange("email", e.target.value)}
                placeholder="qa@spiceco.example"
                className={`mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none ${
                  errors.email ? "ring-red-300" : ""
                }`}
              />
              {errors.email && <div className="text-xs text-red-600 mt-1">{errors.email}</div>}
            </div>
          </div>

          {/* phone + address */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => onChange("phone", e.target.value)}
                placeholder="+1 555 0101"
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Address</label>
              <input
                value={form.address}
                onChange={(e) => onChange("address", e.target.value)}
                placeholder="42 Food Park, NY"
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>
          </div>

          {/* notes */}
          <div>
            <label className="block text-sm font-medium">Notes</label>
            <textarea
              rows={4}
              value={form.notes}
              onChange={(e) => onChange("notes", e.target.value)}
              placeholder="Optional notes..."
              className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
            />
          </div>

          {/* hint */}
          <div className="flex items-start gap-2 text-xs text-[var(--muted)]">
            <Info className="w-4 h-4 mt-0.5" />
            <span>You can edit supplier details later from the supplier profile page.</span>
          </div>
        </div>

        {/* footer */}
        <div className="px-4 py-3 border-t bg-white/60 flex items-center justify-end gap-2">
          <Link
            to="/suppliers"
            className="rounded-xl px-3 py-2 text-sm ring-1 ring-black/10 bg-white hover:bg-black/5"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={onReset}
            className="rounded-xl px-3 py-2 text-sm ring-1 ring-black/10 bg-white hover:bg-black/5"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl text-white px-3 py-2 text-sm shadow
                       bg-[var(--brand-500)] hover:bg-[var(--brand-600)] disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Supplier
          </button>
        </div>
      </form>
    </div>
  );
}
