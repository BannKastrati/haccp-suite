// src/pages/CcpDetailsPage.jsx
import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { getCcp, deleteCcp } from "../services/ccpService.js";
import ConfirmDeleteModal from "../ui/ConfirmDeleteModal.jsx";
import { useToast } from "../ui/Toaster.jsx";

export default function CcpDetailsPage() {
  const { id } = useParams();
  const ccpId = Number(id);
  const nav = useNavigate();
  const toast = useToast();

  const [ccp, setCcp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    if (!ccpId) return;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getCcp(ccpId);
        setCcp(data);
      } catch (e) {
        console.error(e);
        setError("Failed to load CCP.");
      } finally {
        setLoading(false);
      }
    })();
  }, [ccpId]);

  async function handleDelete() {
    if (!ccp) return;
    try {
      await deleteCcp(ccp.id);
      toast.push({ title: "Deleted", description: `“${ccp.name}” was removed.` });
      const target = ccp.companyId ? `/companies/${ccp.companyId}` : "/ccp";
      nav(target);
    } catch (e) {
      console.error(e);
      toast.push({ variant: "error", title: "Delete failed", description: "Please try again." });
    }
  }

  if (loading) return <div className="p-6 max-w-3xl mx-auto">Loading…</div>;
  if (error) return <div className="p-6 max-w-3xl mx-auto text-rose-600">{error}</div>;
  if (!ccp) return <div className="p-6 max-w-3xl mx-auto">CCP not found.</div>;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold">{ccp.name}</h2>
        <div className="flex gap-2">
          <Link
            to={`/ccp/${ccp.id}/edit`}
            className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
          >
            ✏️ Edit
          </Link>
          <button
            onClick={() => setShowDelete(true)}
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
          >
            Delete
          </button>
          <button
            onClick={() => nav(-1)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50"
          >
            ← Back
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-4">
        {/* Tags */}
        <div className="flex flex-wrap gap-2">
          {ccp.hazardName && (
            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700 border border-gray-200">
              Hazard: {ccp.hazardName}
            </span>
          )}
          {ccp.criticalLimit && (
            <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700 border border-blue-200">
              Critical limit: {ccp.criticalLimit}
            </span>
          )}
          {ccp.companyId && (
            <Link
              to={`/companies/${ccp.companyId}`}
              className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
            >
              View company #{ccp.companyId}
            </Link>
          )}
        </div>

        {/* Description */}
        <section>
          <h3 className="font-semibold mb-1">Description</h3>
          <p className="text-gray-700">{ccp.description || "—"}</p>
        </section>

        {/* Monitoring Procedure */}
        <section>
          <h3 className="font-semibold mb-1">Monitoring procedure</h3>
          <p className="whitespace-pre-wrap text-gray-700">
            {ccp.monitoringProcedure || "—"}
          </p>
        </section>

        {/* Corrective Action */}
        <section>
          <h3 className="font-semibold mb-1">Corrective action</h3>
          <p className="whitespace-pre-wrap text-gray-700">
            {ccp.correctiveAction || "—"}
          </p>
        </section>
      </div>

      {/* Delete modal */}
      <ConfirmDeleteModal
        open={showDelete}
        title="Delete this CCP?"
        description={`This will permanently remove “${ccp.name}”.`}
        danger
        onCancel={() => setShowDelete(false)}
        onConfirm={async () => {
          setShowDelete(false);
          await handleDelete();
        }}
      />
    </div>
  );
}
