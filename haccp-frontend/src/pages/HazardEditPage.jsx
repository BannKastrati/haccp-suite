// src/pages/HazardEditPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getHazard, updateHazard } from "../services/hazardService";
import { useToast } from "../ui/Toaster.jsx";
import SoftSelect from "../ui/SoftSelect.jsx";
import Button from "../ui/Button.jsx";

const hazardTypes = ["Physical", "Chemical", "Biological"];

const riskBadgeClass = (s) => {
  if (s <= 6) return "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (s <= 12) return "bg-amber-100 text-amber-800 border-amber-200";
  return "bg-rose-100 text-rose-700 border-rose-200";
};

export default function HazardEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [type, setType] = useState(hazardTypes[0]);
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState(1);
  const [likelihood, setLikelihood] = useState(1);

  const [companyId, setCompanyId] = useState(null);
  const [companies, setCompanies] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  const risk = useMemo(
    () => Number(severity || 0) * Number(likelihood || 0),
    [severity, likelihood]
  );

  const typeOptions = useMemo(
    () => [
      { id: "", label: "Choose type…" },
      ...hazardTypes.map((t) => ({ id: t, label: t })),
    ],
    []
  );

  const companyOptions = useMemo(() => {
    const items = companies.map((c) => ({ id: c.id, label: c.name }));
    return [{ id: "", label: "Choose company…" }, ...items];
  }, [companies]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError("");
        const h = await getHazard(id);

        setName(h.name ?? "");
        setType(h.type ?? hazardTypes[0]);
        setDescription(h.description ?? "");
        setSeverity(h.severity ?? 1);
        setLikelihood(h.likelihood ?? 1);

        let cid = h.companyId ?? null;
        if (!cid) {
          try {
            const me = JSON.parse(localStorage.getItem("me") || "{}");
            if (me?.companyId) cid = me.companyId;
          } catch {}
        }
        setCompanyId(cid ? Number(cid) : null);
      } catch (e) {
        console.error(e);
        setError("Failed to load hazard.");
        toast.push({
          title: "Load failed",
          description: "Could not load hazard.",
          variant: "error",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, toast]);

  useEffect(() => {
  (async () => {
    try {
      const res = await fetch("/api/companies", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(await res.text());

      const data = await res.json();
      // prano edhe forma {items: [...]}
      const list = Array.isArray(data) ? data : (data.items ?? data.Items ?? []);
      setCompanies(list);

      if (!companyId && list.length === 1) {
        setCompanyId(Number(list[0].id));
      }
    } catch (err) {
      console.warn("Failed to load companies", err);
    }
  })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);


  async function submit(e) {
    e.preventDefault();
    setError("");

    if (!name.trim()) return setError("Name is required");
    if (!type || String(type).trim() === "") return setError("Type is required");
    if (!companyId || Number(companyId) <= 0) {
      setError("CompanyId is required");
      toast.push({
        title: "Validation",
        description: "Please select a company.",
        variant: "error",
      });
      return;
    }

    try {
      setSaving(true);
      await updateHazard(id, {
        name,
        type,
        description,
        severity: Number(severity),
        likelihood: Number(likelihood),
        companyId: Number(companyId),
      });
      toast.push({
        title: "Hazard updated",
        description: name || `Hazard #${id}`,
        variant: "success",
      });
      navigate("/hazards");
    } catch (e) {
      console.error(e);
      setError(e?.message || "Failed to save changes.");
      toast.push({
        title: "Update failed",
        description: e?.message || "Failed to save changes.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Edit Hazard</h2>
          <Link to="/hazards" className="text-sm underline">← Back to list</Link>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">Loading…</div>
      </>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">Edit Hazard</h2>
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${riskBadgeClass(risk)}`}
            title="Severity × Likelihood"
          >
            Risk {risk}
          </span>
          <Link to="/hazards" className="text-sm underline">← Back to list</Link>
        </div>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <form onSubmit={submit} className="grid gap-4 p-5 md:grid-cols-2">
          {/* Name */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Name <span className="text-rose-600">*</span>
            </label>
            <input
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Fire"
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Type <span className="text-rose-600">*</span>
            </label>
            <SoftSelect
              options={typeOptions}
              value={type ?? ""}
              onChange={(id) => setType(id)}
            />
          </div>

          {/* Company */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Company <span className="text-rose-600">*</span>
            </label>
            <SoftSelect
              options={companyOptions}
              value={companyId ?? ""}
              onChange={(id) => setCompanyId(id ? Number(id) : null)}
            />
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
            />
          </div>

          {/* Severity / Likelihood */}
          <div>
            <label className="block text-sm font-medium mb-1">Severity (1–5)</label>
            <input
              type="number"
              min={1}
              max={5}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Likelihood (1–5)</label>
            <input
              type="number"
              min={1}
              max={5}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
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
              <span className="text-xs text-gray-500">Update the fields and save.</span>
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/hazards")}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="primary"   // ➜ ngjyra #247ba0 (nga Button.jsx)
                disabled={saving}
              >
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </form>
      </section>
    </>
  );
}
