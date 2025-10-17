// src/components/AddHazard.jsx
import React, { useEffect, useMemo, useState } from "react";
import { addHazard } from "../services/hazardService";
import { useToast } from "../ui/Toaster.jsx";
import SoftSelect from "../ui/SoftSelect.jsx";
import Button from "../ui/Button.jsx";

/* ---------------- helpers: read user + roles ---------------- */
function readMe() {
  try {
    const raw = localStorage.getItem("me");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function roleNamesFromMe(me) {
  if (!me) return [];
  if (Array.isArray(me.roles) && me.roles.length) {
    return me.roles.map((r) => String(r).toLowerCase());
  }
  if (typeof me.roleLevel === "number") {
    if (me.roleLevel === 2) return ["admin"];
    if (me.roleLevel === 1) return ["verifier"];
    return ["operator"];
  }
  return [];
}

/* --------- Type options (API expects strings) --------- */
const TYPE_OPTIONS = [
  { id: "Biological", label: "Biological" },
  { id: "Chemical",   label: "Chemical" },
  { id: "Physical",   label: "Physical" },
];

export default function AddHazard({ onCreated }) {
  const toast = useToast();

  const me = useMemo(() => readMe(), []);
  const roles = useMemo(() => roleNamesFromMe(me), [me]);
  const isGlobal = roles.includes("admin") || roles.includes("verifier");
  const lockedCompanyId = !isGlobal ? (me?.companyId ?? null) : null;

  // form state
  const [name, setName] = useState("");
  const [typeId, setTypeId] = useState(TYPE_OPTIONS[0].id); // "Biological" | "Chemical" | "Physical"
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState(1);
  const [likelihood, setLikelihood] = useState(1);

  const [companyId, setCompanyId] = useState(lockedCompanyId);
  const [companies, setCompanies] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* --------- load companies only for Admin/Verifier --------- */
  useEffect(() => {
    if (!isGlobal) {
      // For CompanyAdmin/Operator we lock the company (no API call)
      const myId = me?.companyId ? Number(me.companyId) : null;
      const fakeName =
        me?.companyName || me?.company?.name || (myId ? `Company #${myId}` : "My company");
      setCompanies(myId ? [{ id: myId, name: fakeName }] : []);
      if (!companyId && myId) setCompanyId(myId);
      return;
    }

    // Global roles: load list
    (async () => {
      try {
        const res = await fetch("/api/companies", { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(await res.text());
        const list = await res.json();
        const arr = Array.isArray(list) ? list : [];
        setCompanies(arr);
        if (!companyId && arr.length === 1) setCompanyId(Number(arr[0].id));
      } catch {
        // ignore
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGlobal]);

  /* --------- risk chip --------- */
  const risk = Number(severity || 0) * Number(likelihood || 0);
  const riskBadgeClass = (s) =>
    s <= 6
      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
      : s <= 12
      ? "bg-amber-100 text-amber-800 border-amber-200"
      : "bg-rose-100 text-rose-700 border-rose-200";

  /* --------- submit --------- */
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    if (!trimmedName) return setError("Name is required.");
    if (!typeId) return setError("Type is required.");
    if (!companyId) return setError("Company is required.");
    if (Number(severity) < 1 || Number(severity) > 5) return setError("Severity must be 1–5.");
    if (Number(likelihood) < 1 || Number(likelihood) > 5) return setError("Likelihood must be 1–5.");

    setLoading(true);
    try {
      await addHazard({
        name: trimmedName,
        description: (description || "").trim(),
        type: String(typeId),           // send STRING to API
        severity: Number(severity),
        likelihood: Number(likelihood),
        companyId: Number(companyId),
      });

      toast.push({ title: "Hazard created", description: trimmedName, variant: "success" });

      // reset (keep company if locked, or one-company case)
      setName("");
      setTypeId(TYPE_OPTIONS[0].id);
      setDescription("");
      setSeverity(1);
      setLikelihood(1);
      if (isGlobal && companies.length === 1) setCompanyId(Number(companies[0].id));

      onCreated?.();
    } catch (err) {
      const msg = err?.response?.data?.title || err?.message || "Failed to create hazard.";
      setError(msg);
      toast.push({ title: "Create failed", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  const companyName =
    companies.find((c) => Number(c.id) === Number(companyId))?.name ?? "";

  return (
    <section className="mb-6 rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">
        <span className="text-yellow-500 text-2xl leading-none">⚠️</span>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Add new hazard</h3>
          <p className="text-xs text-gray-500">
            Provide details below. Severity and Likelihood are 1–5.
          </p>
        </div>
        <div className="ml-auto hidden md:flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${riskBadgeClass(
              risk
            )}`}
            title="Severity × Likelihood"
          >
            Risk {risk}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 p-5 md:grid-cols-2">
        {/* Name */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Name <span className="text-rose-600">*</span>
          </label>
          <input
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            placeholder="e.g., Fire"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {/* Type — SoftSelect (controlled by ID) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Type <span className="text-rose-600">*</span>
          </label>
          <SoftSelect
            options={TYPE_OPTIONS}
            value={typeId} // controlled primitive
            onChange={(val) =>
              setTypeId(
                typeof val === "string"
                  ? val
                  : (val?.id ?? val?.label ?? "")
              )
            }
            labelKey="label"
            valueKey="id"
            placeholder="Choose type…"
            className="w-full"
            menuClassName="z-50 rounded-lg border border-gray-200 shadow-lg bg-white"
            optionClassName="px-3 py-2 text-sm ui-active:bg-indigo-50 ui-selected:bg-indigo-100 ui-active:text-indigo-700 ui-selected:text-indigo-800"
            valueClassName="text-gray-900"
          />
        </div>

        {/* Company — locked for CompanyAdmin/Operator */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Company <span className="text-rose-600">*</span>
          </label>
          <SoftSelect
            options={
              isGlobal ? companies : companies.filter((c) => Number(c.id) === Number(companyId))
            }
            value={companies.find((c) => Number(c.id) === Number(companyId))?.id ?? companyId ?? null}
            onChange={(opt) => setCompanyId(opt?.id ?? opt ?? null)}
            labelKey="name"
            valueKey="id"
            placeholder="Choose company…"
            disabled={!isGlobal}
            className="w-full"
            menuClassName="z-50 rounded-lg border border-gray-200 shadow-lg bg-white"
            optionClassName="px-3 py-2 text-sm ui-active:bg-indigo-50 ui-selected:bg-indigo-100 ui-active:text-indigo-700 ui-selected:text-indigo-800"
            valueClassName="text-gray-900"
          />
          {!isGlobal && (
            <p className="mt-1 text-xs text-gray-500">
              Locked to your company{companyName ? `: ${companyName}` : ""}.
            </p>
          )}
        </div>

        {/* Description */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            rows={3}
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Severity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Severity (1–5)</label>
          <input
            type="number"
            min={1}
            max={5}
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
          />
        </div>

        {/* Likelihood */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Likelihood (1–5)</label>
          <input
            type="number"
            min={1}
            max={5}
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            value={likelihood}
            onChange={(e) => setLikelihood(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="md:col-span-2 flex items-center justify-between">
          {error ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : (
            <span className="text-xs text-gray-500">
              Fields marked <span className="text-rose-600">*</span> are required.
            </span>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setName("");
                setTypeId(TYPE_OPTIONS[0].id);
                setDescription("");
                setSeverity(1);
                setLikelihood(1);
                setError("");
                if (isGlobal && companies.length === 1) {
                  setCompanyId(Number(companies[0].id));
                }
              }}
            >
              Reset
            </Button>
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
