// src/pages/CcpEditPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link, useSearchParams } from "react-router-dom";
import { ChevronDown, FlaskConical, Building2 } from "lucide-react";
import { useToast } from "../ui/Toaster.jsx";
import { getCcp, createCcp, updateCcp } from "../services/ccpService.js";
import { getHazards } from "../services/hazardService.js";
import { getCompanies } from "../services/companyService.js";

export default function CcpEditPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const nav = useNavigate();
  const toast = useToast();
  const [search] = useSearchParams();
  const prefillCompanyId = Number(search.get("companyId")) || null;

  const [hazards, setHazards] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const [model, setModel] = useState({
    id: 0,
    name: "",
    description: "",
    hazardId: "",
    location: "",
    criticalLimit: "",
    monitoringProcedure: "",
    companyId: prefillCompanyId ?? "",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const promises = [getHazards()];
        if (!prefillCompanyId) promises.push(getCompanies());
        const [hz, comps] = await Promise.all(promises);
        setHazards(Array.isArray(hz) ? [...hz].sort((a, b) => a.name.localeCompare(b.name)) : []);
        if (!prefillCompanyId) setCompanies(Array.isArray(comps) ? comps : []);
        if (isEdit) {
          const data = await getCcp(id);
          setModel({
            id: data.id,
            name: data.name ?? "",
            description: data.description ?? "",
            hazardId: data.hazardId ?? "",
            location: data.location ?? "",
            criticalLimit: data.criticalLimit ?? "",
            monitoringProcedure: data.monitoringProcedure ?? "",
            companyId: data.companyId ?? prefillCompanyId ?? "",
          });
        }
      } catch {
        setErr("Failed to load data.");
        toast.push({ variant: "error", title: "Error", description: "Failed to load form data." });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit, prefillCompanyId, toast]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setModel((m) => ({ ...m, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const v = {};
    if (!model.companyId) v.companyId = "Company is required.";
    if (!model.name.trim()) v.name = "Name is required.";
    if (!model.hazardId) v.hazardId = "Hazard is required.";
    if (!model.monitoringProcedure.trim()) v.monitoringProcedure = "Monitoring procedure is required.";
    setErrors(v);
    return Object.keys(v).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setSaving(true);
      setErr("");
      const dto = {
        id: isEdit ? Number(id) : 0,
        name: model.name.trim(),
        description: model.description?.trim() || "",
        hazardId: model.hazardId ? Number(model.hazardId) : null,
        location: model.location?.trim() || "",
        criticalLimit: model.criticalLimit?.trim() || "",
        monitoringProcedure: model.monitoringProcedure?.trim() || "",
        companyId: Number(model.companyId),
      };
      if (isEdit) {
        await updateCcp(Number(id), dto);
        toast.push({ title: "Saved", description: "CCP changes were saved." });
      } else {
        await createCcp(dto);
        toast.push({ title: "Created", description: "New CCP added." });
      }
      nav(dto.companyId ? `/companies/${dto.companyId}` : "/ccp");
    } catch {
      setErr("Save failed. Please check your inputs.");
      toast.push({ variant: "error", title: "Save failed", description: "Please check your inputs and try again." });
    } finally {
      setSaving(false);
    }
  };

  const hazardOptions = useMemo(
    () => hazards.map((h) => ({ value: String(h.id), label: h.name })),
    [hazards]
  );
  const companyOptions = useMemo(
    () => companies.map((c) => ({ value: String(c.id), label: c.name })),
    [companies]
  );

  if (loading) return <div className="p-6 max-w-6xl mx-auto">Loading…</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold">{isEdit ? "Edit CCP" : "New CCP"}</h2>
        <Link
          to={model.companyId ? `/companies/${model.companyId}` : "/ccp"}
          className="text-sm text-[var(--brand-700)] hover:underline"
        >
          ← Back
        </Link>
      </div>

      {err && (
        <div className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-rose-700 ring-1 ring-rose-200">
          {err}
        </div>
      )}

      <div className="rounded-2xl bg-[var(--card)] p-4 shadow-sm hover:shadow-md transition-shadow ring-1 ring-black/5">
        <form onSubmit={onSubmit} className="space-y-4">
          {prefillCompanyId ? (
            <div className="text-sm">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                <Building2 className="w-3.5 h-3.5" />
                Company ID: {prefillCompanyId}
              </span>
            </div>
          ) : (
            <Select
              icon={<Building2 className="w-4 h-4 text-[var(--muted)]" />}
              label="Company"
              placeholder="Select a company…"
              value={model.companyId ? String(model.companyId) : ""}
              onChange={(val) => {
                setModel((m) => ({ ...m, companyId: val }));
                setErrors((e) => ({ ...e, companyId: "" }));
              }}
              options={companyOptions}
              error={errors.companyId}
            />
          )}

          <Field label="Name" error={errors.name}>
            <input
              name="name"
              value={model.name}
              onChange={onChange}
              className="mt-1 w-full rounded-xl px-3 py-2 ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-[var(--brand-300)]"
              required
            />
          </Field>

          <Field label="Description">
            <textarea
              name="description"
              value={model.description}
              onChange={onChange}
              rows={3}
              className="mt-1 w-full rounded-xl px-3 py-2 ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-[var(--brand-300)]"
            />
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              icon={<FlaskConical className="w-4 h-4 text-[var(--muted)]" />}
              label="Hazard"
              placeholder="Select a hazard…"
              value={model.hazardId ? String(model.hazardId) : ""}
              onChange={(val) => {
                setModel((m) => ({ ...m, hazardId: val }));
                setErrors((e) => ({ ...e, hazardId: "" }));
              }}
              options={hazardOptions}
              error={errors.hazardId}
            />

            <Field label="Location">
              <input
                name="location"
                value={model.location}
                onChange={onChange}
                placeholder="e.g. Pasteurizer outlet"
                className="mt-1 w-full rounded-xl px-3 py-2 ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-[var(--brand-300)]"
              />
            </Field>

            <Field label="Critical Limit">
              <input
                name="criticalLimit"
                value={model.criticalLimit}
                onChange={onChange}
                placeholder="e.g. ≥72°C for 15s"
                className="mt-1 w-full rounded-xl px-3 py-2 ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-[var(--brand-300)]"
              />
            </Field>
          </div>

          <Field label="Monitoring Procedure" error={errors.monitoringProcedure}>
            <textarea
              name="monitoringProcedure"
              value={model.monitoringProcedure}
              onChange={onChange}
              rows={6}
              placeholder="e.g. Check outlet temp every 15 min; log in CCP-01."
              className="mt-1 w-full rounded-xl px-3 py-2 ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-[var(--brand-300)]"
            />
          </Field>

          <div className="pt-2 flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[var(--brand-600)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--brand-700)] disabled:opacity-60"
            >
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Create"}
            </button>
            <Link
              to={model.companyId ? `/companies/${model.companyId}` : "/ccp"}
              className="text-sm text-[var(--brand-700)] hover:underline"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      {children}
      {error ? <div className="mt-1 text-xs text-rose-600">{error}</div> : null}
    </div>
  );
}

function Select({ icon, label, placeholder, value, onChange, options, error }) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const currentLabel = useMemo(() => options.find((o) => o.value === value)?.label || "", [options, value]);

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <div ref={ref} className="relative mt-1">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`w-full inline-flex items-center justify-between gap-2 rounded-xl bg-[var(--card)] px-3 py-2 text-sm ring-1 ring-black/10 shadow-sm hover:bg-black/5 ${error ? "ring-rose-300" : ""}`}
        >
          <span className="flex items-center gap-2">
            {icon}
            <span className={currentLabel ? "" : "text-[var(--muted)]"}>
              {currentLabel || placeholder}
            </span>
          </span>
          <ChevronDown className={`w-4 h-4 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <div className="absolute z-30 mt-1 w-full max-h-64 overflow-auto rounded-xl bg-white shadow-lg ring-1 ring-black/10">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm
                  ${value === opt.value
                    ? "bg-[var(--brand-50)] text-[var(--brand-700)]"
                    : "hover:bg-[var(--brand-50)]"}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {error ? <div className="mt-1 text-xs text-rose-600">{error}</div> : null}
    </div>
  );
}
