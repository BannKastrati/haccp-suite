import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  getCompany,
  getCompanyTypes,
  updateCompany,
} from "../services/companyService.js";

export default function CompanyEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [companyTypeId, setCompanyTypeId] = useState("");
  const [types, setTypes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr("");

        const [c, t] = await Promise.all([getCompany(id), getCompanyTypes()]);
        setTypes(t);

        setName(c?.name ?? "");
        setDescription(c?.description ?? "");
        // Prefer explicit id if present; otherwise try nested
        const typeId =
          c?.companyTypeId ??
          c?.companyType?.id ??
          (t.length ? t[0].id : "");
        setCompanyTypeId(String(typeId));
      } catch (e) {
        console.error(e);
        setErr("Failed to load company.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!name.trim()) return setErr("Name is required");
    if (!companyTypeId) return setErr("Company type is required");

    try {
      setSaving(true);
      await updateCompany(id, {
        name: name.trim(),
        description: description.trim(),
        companyTypeId: Number(companyTypeId),
      });
      navigate("/companies");
    } catch (e) {
      console.error(e);
      setErr(e?.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Edit Company</h2>
          <Link to="/companies" className="text-sm underline">← Back to list</Link>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">Loading…</div>
      </>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">Edit Company</h2>
        <Link to="/companies" className="text-sm underline">← Back to list</Link>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <form onSubmit={submit} className="grid gap-4 p-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Name <span className="text-rose-600">*</span>
            </label>
            <input
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., FreshMilk Ltd"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Company Type <span className="text-rose-600">*</span>
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              value={companyTypeId}
              onChange={(e) => setCompanyTypeId(e.target.value)}
            >
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary"
            />
          </div>

          <div className="md:col-span-2 flex items-center justify-between">
            {err ? (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {err}
              </div>
            ) : (
              <span className="text-xs text-gray-500">Update the fields and save.</span>
            )}

            <div className="flex items-center gap-2">
              <Link
                to="/companies"
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      </section>
    </>
  );
}
