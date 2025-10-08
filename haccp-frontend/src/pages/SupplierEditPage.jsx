// src/pages/SupplierEditPage.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../services/authService.js";

export default function SupplierEditPage() {
  const { id } = useParams();
  const nav = useNavigate();

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const [form, setForm] = useState({
    companyId: "",
    name: "",
    contactName: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });

  // load supplier + companies
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setErr("");

        // supplier
        const sRes = await apiFetch(`/suppliers/${id}`, { headers: { Accept: "application/json" } });
        if (!sRes?.ok) throw new Error(`Failed to load supplier (HTTP ${sRes?.status})`);
        const s = await sRes.json();

        // companies (for dropdown)
        const cRes = await apiFetch("/company", { headers: { Accept: "application/json" } });
        if (!cRes?.ok) throw new Error(`Failed to load companies (HTTP ${cRes?.status})`);
        const c = await cRes.json();

        if (!cancelled) {
          const rows = Array.isArray(c) ? c : [];
          setCompanies(rows.sort((a, b) => a.name.localeCompare(b.name)));
          setForm({
            companyId: String(s.companyId ?? ""),
            name: s.name ?? "",
            contactName: s.contactName ?? "",
            email: s.email ?? "",
            phone: s.phone ?? "",
            address: s.address ?? "",
            notes: s.notes ?? "",
          });
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setErr("Failed to load data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  function input(name, props = {}) {
    return (
      <input
        value={form[name] ?? ""}
        onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))}
        className={`w-full rounded-lg border px-3 py-2 text-sm ${props.className || ""}`}
        {...props}
      />
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");

    if (!form.companyId || !form.name.trim()) {
      setErr("Company and Name are required.");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        companyId: Number(form.companyId),
        name: form.name.trim(),
        contactName: form.contactName?.trim() || null,
        email: form.email?.trim() || null,
        phone: form.phone?.trim() || null,
        address: form.address?.trim() || null,
        notes: form.notes?.trim() || null,
      };

      const res = await apiFetch(`/suppliers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res?.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res?.status}`);
      }

      // go to details
      nav(`/suppliers/${id}`, { replace: true });
    } catch (e) {
      console.error(e);
      setErr(e.message || "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">Edit Supplier</h1>
        <div className="flex gap-2">
          <Link to={`/suppliers/${id}`} className="rounded-xl px-3 py-2 text-sm bg-[var(--card)] ring-1 ring-black/10 hover:bg-black/5">
            Cancel
          </Link>
        </div>
      </div>

      {err && (
        <div className="rounded-lg bg-red-50 text-red-700 px-3 py-2 text-sm ring-1 ring-red-200">
          {err}
        </div>
      )}

      {loading ? (
        <div className="p-4 text-sm text-[var(--muted)]">Loading…</div>
      ) : (
        <form onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-3xl">
          {/* Company */}
          <div className="lg:col-span-1">
            <label className="block text-xs text-[var(--muted)] mb-1">Company *</label>
            <select
              value={form.companyId}
              onChange={(e) => setForm((f) => ({ ...f, companyId: e.target.value }))}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              required
            >
              <option value="">Select a company…</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Name */}
          <div className="lg:col-span-1">
            <label className="block text-xs text-[var(--muted)] mb-1">Supplier Name *</label>
            {input("name", { required: true, placeholder: "SpiceCo Ltd" })}
          </div>

          {/* Contact */}
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Contact Name</label>
            {input("contactName", { placeholder: "Mira K." })}
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Email</label>
            {input("email", { type: "email", placeholder: "qa@spiceco.example" })}
          </div>

          {/* Phone */}
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Phone</label>
            {input("phone", { placeholder: "+1 555 0101" })}
          </div>

          {/* Address */}
          <div className="lg:col-span-2">
            <label className="block text-xs text-[var(--muted)] mb-1">Address</label>
            {input("address", { placeholder: "42 Food Park, NY" })}
          </div>

          {/* Notes */}
          <div className="lg:col-span-2">
            <label className="block text-xs text-[var(--muted)] mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              placeholder="Optional notes…"
            />
          </div>

          <div className="lg:col-span-2 flex gap-2">
            <button
              disabled={saving}
              className="rounded-xl px-3 py-2 text-sm text-white bg-[var(--brand-600)] hover:bg-[var(--brand-700)] disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
            <Link
              to={`/suppliers/${id}`}
              className="rounded-xl px-3 py-2 text-sm bg-[var(--card)] ring-1 ring-black/10 hover:bg-black/5"
            >
              Cancel
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
