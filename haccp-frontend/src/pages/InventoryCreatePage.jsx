// src/pages/InventoryCreatePage.jsx
import React, { useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Package, Info, Calendar, Loader2 } from "lucide-react";
import { apiFetch } from "../services/authService.js";
import { useToast } from "../ui/Toaster.jsx";

/* ---------- helpers ---------- */

function toIsoDate(d) {
  if (!d) return null;
  // "YYYY-MM-DD" -> ISO @ 00:00 local
  const iso = new Date(`${d}T00:00:00`);
  return isNaN(iso) ? null : iso.toISOString();
}
function toIso(dt) {
  if (!dt) return null;
  const iso = new Date(dt);
  return isNaN(iso) ? null : iso.toISOString();
}

function daysUntil(dateIso) {
  if (!dateIso) return null;
  const a = new Date(); a.setHours(0,0,0,0);
  const b = new Date(dateIso); b.setHours(0,0,0,0);
  return Math.round((b - a) / 86400000);
}

/* ---------- page ---------- */

export default function InventoryCreatePage() {
  const nav = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    productName: "",
    batchNumber: "",
    quantity: "",
    location: "",
    expirationDate: "",     // input type="date" (YYYY-MM-DD)
    dateReceived: "",       // input type="datetime-local"
    dateShipped: "",        // input type="datetime-local"
  });

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const expPreview = useMemo(() => {
    if (!form.expirationDate) return null;
    const iso = toIsoDate(form.expirationDate);
    const d = daysUntil(iso);
    if (d == null) return null;
    if (d < 0) return { label: "Expired", cls: "bg-red-50 text-red-700" };
    if (d <= 30) return { label: `Expiring in ${d}d`, cls: "bg-amber-50 text-amber-700" };
    return { label: `OK (${d}d)`, cls: "bg-emerald-50 text-emerald-700" };
  }, [form.expirationDate]);

  const onChange = (name, val) => {
    setForm((f) => ({ ...f, [name]: val }));
    setErrors((e) => ({ ...e, [name]: null }));
  };

  const validate = () => {
    const e = {};
    if (!form.productName.trim()) e.productName = "Required";
    const qty = Number(form.quantity);
    if (!form.quantity || Number.isNaN(qty) || qty < 0) e.quantity = "Enter a non-negative number";
    return e;
  };

  const onReset = () => {
    setForm({
      productName: "",
      batchNumber: "",
      quantity: "",
      location: "",
      expirationDate: "",
      dateReceived: "",
      dateShipped: "",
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
      productName: form.productName.trim(),
      batchNumber: form.batchNumber.trim() || null,
      quantity: Number(form.quantity),
      location: form.location.trim() || null,
      expirationDate: toIsoDate(form.expirationDate), // null ose ISO
      dateReceived: toIso(form.dateReceived),          // null ose ISO
      dateShipped: toIso(form.dateShipped),            // null ose ISO
    };

    try {
      setSaving(true);
      const res = await apiFetch("/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res || (res.ok === false)) throw new Error("Save failed");
      toast.success("Inventory item created");
      nav("/inventory");
    } catch (err) {
      console.error(err);
      toast.error("Failed to create item");
      setSaving(false);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight">Add New Inventory Item</h1>
      </div>

      {/* Card */}
      <form
        onSubmit={onSubmit}
        className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm overflow-hidden"
      >
        {/* Card header strip */}
        <div className="px-4 py-3 border-b bg-white/60">
          <div className="flex items-start gap-3">
            <div className="mt-0.5">
              <Package className="w-5 h-5 text-[var(--brand-600)]" />
            </div>
            <div>
              <div className="font-semibold">Add inventory item</div>
              <div className="text-xs text-[var(--muted)]">
                Provide product, lot, quantity and dates. Fields marked
                <span className="mx-1 text-red-600">*</span> are required.
              </div>
            </div>
            {expPreview && (
              <span className={`ml-auto self-start text-xs px-2 py-0.5 rounded-full ${expPreview.cls}`}>
                {expPreview.label}
              </span>
            )}
          </div>
        </div>

        {/* Card body */}
        <div className="p-4 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium">
              Name <span className="text-red-600">*</span>
            </label>
            <input
              value={form.productName}
              onChange={(e) => onChange("productName", e.target.value)}
              placeholder="e.g., Mineral water 1L"
              className={`mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none ${
                errors.productName ? "ring-red-300" : ""
              }`}
            />
            {errors.productName && <div className="text-xs text-red-600 mt-1">{errors.productName}</div>}
          </div>

          {/* Batch + Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Batch / Lot</label>
              <input
                value={form.batchNumber}
                onChange={(e) => onChange("batchNumber", e.target.value)}
                placeholder="e.g., LOT2025-09"
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Location</label>
              <input
                value={form.location}
                onChange={(e) => onChange("location", e.target.value)}
                placeholder="e.g., Depot A"
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>
          </div>

          {/* Quantity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">
                Quantity <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={form.quantity}
                onChange={(e) => onChange("quantity", e.target.value)}
                className={`mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none ${
                  errors.quantity ? "ring-red-300" : ""
                }`}
              />
              {errors.quantity && <div className="text-xs text-red-600 mt-1">{errors.quantity}</div>}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium flex items-center gap-1">
                <Calendar className="w-4 h-4 text-[var(--muted)]" />
                Expiration Date
              </label>
              <input
                type="date"
                value={form.expirationDate}
                onChange={(e) => onChange("expirationDate", e.target.value)}
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium flex items-center gap-1">
                <Calendar className="w-4 h-4 text-[var(--muted)]" />
                Date Received
              </label>
              <input
                type="datetime-local"
                value={form.dateReceived}
                onChange={(e) => onChange("dateReceived", e.target.value)}
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium flex items-center gap-1">
                <Calendar className="w-4 h-4 text-[var(--muted)]" />
                Date Shipped
              </label>
              <input
                type="datetime-local"
                value={form.dateShipped}
                onChange={(e) => onChange("dateShipped", e.target.value)}
                className="mt-1 w-full rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 focus:outline-none"
              />
            </div>
          </div>

          {/* Hint */}
          <div className="flex items-start gap-2 text-xs text-[var(--muted)]">
            <Info className="w-4 h-4 mt-0.5" />
            <span>
              If you leave dates empty, the item will be saved without expiration/received/shipped timestamps.
            </span>
          </div>
        </div>

        {/* Card footer */}
        <div className="px-4 py-3 border-t bg-white/60 flex items-center justify-end gap-2">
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
                       bg-[var(--brand-600)] hover:bg-[var(--brand-700)] disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save
          </button>
        </div>
      </form>

      {/* back link */}
      <div className="mt-3">
        <Link to="/inventory" className="text-sm text-[var(--brand-700)] hover:underline">
          ← Back to inventory
        </Link>
      </div>
    </div>
  );
}
