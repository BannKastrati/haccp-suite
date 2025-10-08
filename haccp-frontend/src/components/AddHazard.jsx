import { useEffect, useMemo, useState } from "react";
import { addHazard } from "../services/hazardService";
import { useToast } from "../ui/Toaster.jsx";
import SoftSelect from "../ui/SoftSelect.jsx";
import Button from "../ui/Button.jsx";

const hazardTypes = ["Physical", "Chemical", "Biological"];

export default function AddHazard({ onCreated }) {
  const [name, setName] = useState("");
  const [type, setType] = useState(hazardTypes[0]); // string
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState(1);
  const [likelihood, setLikelihood] = useState(1);

  const [companyId, setCompanyId] = useState(null); // number
  const [companies, setCompanies] = useState([]);   // [{id,name}]

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  const typeOptions = useMemo(
    () => hazardTypes.map((t) => ({ id: t, name: t })),
    []
  );

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/companies", { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setCompanies(list);
        if (!companyId && list.length === 1) setCompanyId(Number(list[0].id));
      } catch { }
    })();
  }, [companyId]);

  const risk = Number(severity || 0) * Number(likelihood || 0);
  const riskBadgeClass = (s) => {
    if (s <= 6) return "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (s <= 12) return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-rose-100 text-rose-700 border-rose-200";
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!name.trim()) return setError("Name is required");
    if (!type?.trim?.()) return setError("Type is required");
    if (!companyId) return setError("Company is required");

    setLoading(true);
    try {
      await addHazard({
        name,
        description,
        type, // string
        severity: Number(severity),
        likelihood: Number(likelihood),
        companyId: Number(companyId),
      });

      toast.push({
        title: "Hazard created",
        description: name || "New hazard added",
        variant: "success",
      });

      setName("");
      setType(hazardTypes[0]);
      setDescription("");
      setSeverity(1);
      setLikelihood(1);
      onCreated?.();
    } catch (err) {
      const msg = err?.response?.data?.title || err?.message || "Failed to create hazard";
      setError(msg);
      toast.push({ title: "Create failed", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">
        <span className="text-yellow-500 text-2xl leading-none">⚠️</span>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Add new hazard</h3>
          <p className="text-xs text-gray-500">Provide details below. Severity and Likelihood are 1–5.</p>
        </div>
        <div className="ml-auto hidden md:flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${riskBadgeClass(risk)}`}
            title="Severity × Likelihood"
          >
            Risk {risk}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 p-5 md:grid-cols-2">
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

        {/* Type — SoftSelect */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Type <span className="text-rose-600">*</span>
          </label>
          <SoftSelect
            options={typeOptions}
            value={type}
            onChange={(opt) => setType(opt?.name || opt?.label || "")}
            getOptionLabel={(o) => o.name ?? o.label ?? o}
            getOptionValue={(o) => o.id ?? o.name ?? o}
            placeholder="Choose type…"
          // ose labelKey="name" valueKey="id"
          />
        </div>

        {/* Company — SoftSelect */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Company <span className="text-rose-600">*</span>
          </label>
          <SoftSelect
            options={companies}
            value={companyId}
            onChange={(opt) => setCompanyId(opt?.id ?? null)}
            getOptionLabel={(c) => c.name}
            getOptionValue={(c) => c.id}
            placeholder="Choose company…"
          // ose labelKey="name" valueKey="id"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            rows={3}
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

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
                setType(hazardTypes[0]);
                setDescription("");
                setSeverity(1);
                setLikelihood(1);
                setError("");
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
