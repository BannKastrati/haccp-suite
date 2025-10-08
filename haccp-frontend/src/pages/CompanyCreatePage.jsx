// src/pages/CompanyCreatePage.jsx
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { createCompany, getCompanyTypes } from "../services/companyService.js";
import { useToast } from "../ui/Toaster.jsx";
import Button from "../ui/Button.jsx";

/* ---------- Soft, borderless dropdown ---------- */
function SoftSelect({ value, onChange, options, className = "", menuClassName = "" }) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onDocDown(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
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
    if (open && ref.current) {
      const btn = ref.current.querySelector("button[data-softselect-trigger]");
      const rect = btn?.getBoundingClientRect();
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        setDropUp(spaceBelow < 220);
      }
    }
  }, [open]);

  const current =
    options.find((o) => String(o.id) === String(value))?.label ??
    options[0]?.label ?? "";

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        data-softselect-trigger
        onClick={() => setOpen((v) => !v)}
        className="w-full h-10 inline-flex items-center justify-between rounded-xl
                   bg-white px-3 shadow-sm ring-1 ring-black/5
                   hover:bg-black/5 transition-colors"
      >
        <span className="truncate text-sm">{current}</span>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          className={`absolute z-40 ${dropUp ? "bottom-full mb-1" : "top-full mt-1"} left-0
                      max-h-[60vh] overflow-auto rounded-xl bg-white shadow-lg
                      ring-1 ring-black/10 ${menuClassName}`}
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
/* ----------------------------------------------- */

export default function CompanyCreatePage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [companyTypeId, setCompanyTypeId] = useState(null);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const data = await getCompanyTypes();
        setTypes(data);
        setCompanyTypeId(data?.[0]?.id ?? null);
      } catch (e) {
        console.error(e);
        setError("Failed to load company types.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Name is required");
    if (!companyTypeId) return setError("Company type is required");

    try {
      setSaving(true);
      await createCompany({ name, description, companyTypeId: Number(companyTypeId) });
      toast.push({ title: "Company created", description: name, variant: "success" });
      navigate("/companies");
    } catch (e) {
      console.error(e);
      const msg = e?.message || "Failed to create company.";
      setError(msg);
      toast.push({ title: "Create failed", description: msg, variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="px-6 py-8 max-w-4xl mx-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Add Company</h2>
          <Link to="/companies" className="text-sm underline">← Back to list</Link>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">Loading…</div>
      </div>
    );
  }

  const typeOptions = (types || []).map(t => ({ id: String(t.id), label: t.name }));

  return (
    <div className="px-6 py-8 max-w-4xl mx-auto">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold">Add Company</h2>
        <Link to="/companies" className="text-sm underline">← Back to list</Link>
      </div>

      <section className="rounded-2xl bg-[var(--card)] p-6 shadow-sm ring-1 ring-black/5">
        <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Name */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Name <span className="text-rose-600">*</span>
            </label>
            <input
              className="w-full h-10 rounded-xl bg-white px-3 shadow-sm ring-1 ring-black/5
                         focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Acme Foods Ltd."
            />
          </div>

          {/* Company Type — SoftSelect */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Company Type <span className="text-rose-600">*</span>
            </label>
            <SoftSelect
              value={companyTypeId != null ? String(companyTypeId) : ""}
              onChange={(id) => setCompanyTypeId(id)}
              options={typeOptions}
              menuClassName="min-w-[12rem]"
            />
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              rows={4}
              className="w-full min-h-[120px] rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-black/5
                         focus:outline-none focus:ring-2 focus:ring-[var(--brand-500)]/30"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
            />
          </div>

          {/* Footer */}
          <div className="md:col-span-2 mt-2 flex items-center justify-between">
            {error ? (
              <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">
                {error}
              </div>
            ) : (
              <span className="text-xs text-[var(--muted)]">
                Fields marked <span className="text-rose-600">*</span> are required.
              </span>
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setName("");
                  setDescription("");
                  setCompanyTypeId(types?.[0]?.id ?? null);
                }}
              >
                Reset
              </Button>

              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
