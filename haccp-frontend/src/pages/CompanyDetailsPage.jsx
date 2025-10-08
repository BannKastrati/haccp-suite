// src/pages/CompanyDetailsPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";

import { useToast } from "../ui/Toaster.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";

import { getCompany } from "../services/companyService.js";
import { getCcpsByCompany, deleteCcp } from "../services/ccpService.js";

export default function CompanyDetailsPage() {
  const { id } = useParams();
  const companyId = Number(id);
  const nav = useNavigate();
  const toast = useToast();

  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [ccps, setCcps] = useState([]);
  const [ccpLoading, setCcpLoading] = useState(true);
  const [ccpError, setCcpError] = useState("");

  // ui state
  const [q, setQ] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null); // the CCP object

  // Load company
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getCompany(companyId);
        setCompany(data);
      } catch (e) {
        console.error(e);
        setError("Failed to load company.");
        toast.push({ variant: "error", title: "Error", description: "Failed to load company." });
      } finally {
        setLoading(false);
      }
    })();
  }, [companyId, toast]);

  // Load CCPs for this company
  useEffect(() => {
    if (!companyId) return;
    (async () => {
      try {
        setCcpLoading(true);
        setCcpError("");
        const list = await getCcpsByCompany(companyId);
        setCcps(Array.isArray(list) ? list : []);
      } catch (e) {
        console.error(e);
        setCcpError("Failed to load CCPs for this company.");
        toast.push({ variant: "error", title: "Error", description: "Failed to load CCPs." });
      } finally {
        setCcpLoading(false);
      }
    })();
  }, [companyId, toast]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return ccps;
    return ccps.filter((c) => {
      const hay = [
        c.name,
        c.hazardName,
        c.description,
        c.criticalLimit,
        c.location,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(term);
    });
  }, [q, ccps]);

  const askDelete = (ccp) => {
    setPendingDelete(ccp);
    setConfirmOpen(true);
  };

  const doDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteCcp(pendingDelete.id);
      setCcps((prev) => prev.filter((x) => x.id !== pendingDelete.id));
      toast.push({ title: "Deleted", description: `"${pendingDelete.name}" was removed.` });
    } catch (e) {
      console.error(e);
      toast.push({ variant: "error", title: "Delete failed", description: "Could not delete CCP." });
    } finally {
      setConfirmOpen(false);
      setPendingDelete(null);
    }
  };

  if (loading) return <div className="p-6 max-w-3xl mx-auto">Loading…</div>;
  if (error) return <div className="p-6 max-w-3xl mx-auto text-rose-600">{error}</div>;
  if (!company) return <div className="p-6 max-w-3xl mx-auto">No company found.</div>;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold">{company.name}</h2>
        <div className="flex gap-2">
          <Link
            to={`/companies/${company.id}/edit`}
            className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
          >
            ✏️ Edit
          </Link>
          <button
            onClick={() => nav(-1)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50"
          >
            ← Back
          </button>
        </div>
      </div>

      {/* Company card */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm mb-6">
        <p>
          <strong>Description:</strong> {company.description || "—"}
        </p>
        <p className="mt-2">
          <strong>Type:</strong> {company.companyTypeName || "—"}
        </p>
      </div>

      {/* CCP section header */}
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xl font-semibold">CCPs for this company</h3>

        {/* compact search */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search CCPs…"
              className="w-56 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {/* Optional: small clear button */}
            {q && (
              <button
                onClick={() => setQ("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <Link
            to={`/ccp/new?companyId=${companyId}`}
            className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + Add CCP
          </Link>
        </div>
      </div>

      {/* CCP list */}
      {ccpLoading && <p className="text-sm text-gray-500">Loading CCPs…</p>}
      {ccpError && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
          {ccpError}
        </div>
      )}
      {!ccpLoading && !ccpError && filtered.length === 0 && (
        <p className="text-gray-500 italic">No CCPs match your search.</p>
      )}

      <ul className="space-y-3">
        {filtered.map((c) => (
          <li key={c.id} className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-medium text-gray-900 truncate">
                  <Link to={`/ccp/${c.id}`} className="hover:underline">
                    {c.name}
                  </Link>
                </h4>
                <div className="mt-1 flex flex-wrap gap-2">
                  {c.hazardName && (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 border border-gray-200">
                      Hazard: {c.hazardName}
                    </span>
                  )}
                  {c.criticalLimit && (
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700 border border-blue-200">
                      Critical limit: {c.criticalLimit}
                    </span>
                  )}
                </div>
                {c.description && <p className="mt-2 text-sm text-gray-600">{c.description}</p>}
              </div>

              <div className="flex flex-none items-center gap-2">
                <Link
                  to={`/ccp/${c.id}/edit`}
                  className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  Edit
                </Link>
                <button
                  onClick={() => askDelete(c)}
                  className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Confirm delete dialog */}
      <ConfirmDialog
        open={confirmOpen}
        title="Delete this CCP?"
        message={
          pendingDelete
            ? `This will permanently remove "${pendingDelete.name}".`
            : "This will permanently remove this CCP."
        }
        confirmText="Delete"
        onCancel={() => {
          setConfirmOpen(false);
          setPendingDelete(null);
        }}
        onConfirm={doDelete}
      />
    </div>
  );
}
