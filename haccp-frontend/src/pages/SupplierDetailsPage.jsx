// src/pages/SupplierDetailPage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, CheckCircle2, XCircle, FileText, Eye } from "lucide-react";
import { apiFetch } from "../services/authService.js";
import { useToast } from "../ui/Toaster.jsx";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
// NEW: import audit service
import { getAudit } from "../services/auditService.js";
import UISoftSelect from "../ui/SoftSelect.jsx";

/* ---------------- helpers ---------------- */
function StatusBadge({ status }) {
  const s = String(status || "").toLowerCase();
  let cls = "inline-flex items-center rounded-full px-2 py-0.5 text-xs border ";
  if (s === "approved" || s === "verified") cls += "bg-emerald-50 text-emerald-700 border-emerald-200";
  else if (s === "rejected") cls += "bg-rose-50 text-rose-700 border-rose-200";
  else cls += "bg-amber-50 text-amber-700 border-amber-200";
  return <span className={cls}>{status || "Pending"}</span>;
}

function computeIsAdmin() {
  try {
    const me = JSON.parse(localStorage.getItem("me"));
    if (Array.isArray(me?.roles)) {
      return me.roles.map(String).map((r) => r.toLowerCase()).includes("admin");
    }
    if (typeof me?.roleLevel === "number") return me.roleLevel === 2;
  } catch {}
  return false;
}
function computeIsVerifier() {
  try {
    const me = JSON.parse(localStorage.getItem("me"));
    if (Array.isArray(me?.roles)) {
      return me.roles.map(String).map((r) => r.toLowerCase()).includes("verifier");
    }
  } catch {}
  return false;
}

function getUserId() {
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    return me?.id ?? me?.userId ?? me?.appUserId ?? 1; // fallback dev
  } catch {
    return 1;
  }
}

const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString() : "—");
const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString() : "—");

// 🔔 robust notifier
function notify(toast, type, message) {
  const payload = {
    type,
    message,
    title: type === "success" ? "Success" : type === "error" ? "Error" : "Notice",
    description: message,
    text: message,
    content: message,
  };
  try {
    if (typeof toast === "function") {
      const r = toast.length <= 1 ? toast(payload) : toast(type, message);
      return r;
    }
    if (toast && typeof toast[type] === "function") {
      const r = toast[type](payload) ?? toast[type](message);
      return r;
    }
    if (toast && typeof toast.push === "function") {
      return toast.push(payload);
    }
  } catch {}
}

// base për “Open” file
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const FILES_BASE =
  (import.meta.env.VITE_FILES_BASE_URL || "").replace(/\/+$/, "") ||
  API_BASE.replace(/\/api$/i, "");
const toFileUrl = (u) => (/^https?:\/\//i.test(u) ? u : `${FILES_BASE}${u?.startsWith("/") ? u : "/" + (u || "")}`);

/* ---------------- Page ---------------- */
export default function SupplierDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();

  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Fallback banner
  const [flash, setFlash] = useState(null); // { type, text }

  const isAdmin = useMemo(() => computeIsAdmin(), []);
  const isVerifier = useMemo(() => computeIsVerifier(), []);

  // --- upload form ---
  const [up, setUp] = useState({ file: null, type: "GMP", expiresOn: "", notes: "" });
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  // --- modal Verify/Reject ---
  const [statusDlg, setStatusDlg] = useState({
    open: false,
    docId: null,
    next: "Verified",
    notes: "",
    busy: false,
  });

  // --- documents + pagination ---
  const [docs, setDocs] = useState({
    items: [],
    total: 0,
    page: 1,
    pageSize: 10,
    loading: false,
  });

  // --- delete modal ---
  const [delOpen, setDelOpen] = useState(false);
  const [delDocId, setDelDocId] = useState(null);

  // --- AUDIT logs (NEW) ---
  const [aud, setAud] = useState({ items: [], loading: false, err: "" });
 async function loadAudit() {
  try {
    setAud({ items: [], loading: true, err: "" });
    const data = await getAudit({
      entityType: "SupplierDocument",
      supplierId: id,       // IMPORTANT
      take: 50
    });
    const items = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
    setAud({ items, loading: false, err: "" });
  } catch (e) {
    console.error(e);
    setAud({ items: [], loading: false, err: e?.message || "Failed to load audit logs" });
  }
}

  async function load() {
    try {
      setLoading(true);
      setErr("");
      const res = await apiFetch(`/suppliers/${id}`, { headers: { Accept: "application/json" } });
      if (!res?.ok) throw new Error(`HTTP ${res?.status}`);
      const data = await res.json();
      setModel(data);
    } catch (e) {
      console.error(e);
      setErr("Failed to load supplier.");
      notify(toast, "error", "Failed to load supplier");
      setFlash({ type: "error", text: "Failed to load supplier" });
    } finally {
      setLoading(false);
    }
  }

  async function loadDocs(p = docs.page, ps = docs.pageSize) {
    try {
      setDocs((d) => ({ ...d, loading: true }));
      const myId = getUserId();
      const res = await apiFetch(
        `/suppliers/${id}/documents?page=${p}&pageSize=${ps}&devUserId=${encodeURIComponent(myId)}`
      );
      if (!res?.ok) throw new Error(`HTTP ${res?.status}`);
      const data = await res.json();
      setDocs({
        items: data.items ?? [],
        total: data.total ?? 0,
        page: data.page ?? p,
        pageSize: data.pageSize ?? ps,
        loading: false,
      });
    } catch (e) {
      console.error(e);
      setDocs((d) => ({ ...d, loading: false }));
    }
  }

  useEffect(() => {
    load();
    loadDocs(1, docs.pageSize);
    loadAudit(); // NEW: ngarko audit logs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function updateStatus(next) {
    try {
      if (String(model?.approvalStatus).toLowerCase() === String(next).toLowerCase()) {
        notify(toast, "info", "Status is already set to this value.");
        setFlash({ type: "info", text: "Status unchanged" });
        setTimeout(() => setFlash(null), 1500);
        return;
      }

      const myId = getUserId();
      const url = `/suppliers/${id}/status?devUserId=${encodeURIComponent(myId)}`;

      const res = await apiFetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res?.ok) throw new Error(`HTTP ${res?.status}`);

      const okMsg = next === "Approved" ? "Supplier approved" : "Supplier rejected";
      notify(toast, next === "Approved" ? "success" : "error", okMsg);
      setFlash({ type: next === "Approved" ? "success" : "error", text: okMsg });

      window.dispatchEvent(new CustomEvent("notify:refresh"));
      await load();
      loadAudit(); // NEW: rifresko edhe audit
      setTimeout(() => setFlash(null), 2000);
    } catch (e) {
      console.error(e);
      notify(toast, "error", "Failed to update status");
      setFlash({ type: "error", text: "Failed to update status" });
      setTimeout(() => setFlash(null), 2500);
    }
  }

  // --- upload dokumenti ---
  async function doUpload() {
    if (!up.file) {
      notify(toast, "error", "Please choose a file.");
      setFlash({ type: "error", text: "Please choose a file." });
      setTimeout(() => setFlash(null), 1500);
      return;
    }
    try {
      setUploading(true);
      const myId = getUserId();
      const fd = new FormData();
      fd.append("File", up.file);
      if (up.type) fd.append("Type", up.type);
      if (up.expiresOn) fd.append("ExpiresOnUtc", up.expiresOn);
      if (up.notes) fd.append("Notes", up.notes);

      const res = await apiFetch(`/suppliers/${id}/documents/upload?devUserId=${encodeURIComponent(myId)}`, {
        method: "POST",
        body: fd,
      });
      if (!res?.ok) throw new Error(`HTTP ${res?.status}`);
      notify(toast, "success", "Document uploaded");
      setFlash({ type: "success", text: "Document uploaded" });
      await loadDocs(1, docs.pageSize);
      loadAudit(); // NEW: rifresko audit pas upload
      setUp({ file: null, type: "GMP", expiresOn: "", notes: "" });
      if (fileRef.current) fileRef.current.value = "";
      setTimeout(() => setFlash(null), 1500);
    } catch (e) {
      console.error(e);
      notify(toast, "error", "Upload failed");
      setFlash({ type: "error", text: "Upload failed" });
      setTimeout(() => setFlash(null), 2000);
    } finally {
      setUploading(false);
    }
  }

  // --- modal Verify/Reject ---
  function openStatusModal(docId, next) {
    setStatusDlg({ open: true, docId, next, notes: "", busy: false });
  }
  function closeStatusModal() {
    setStatusDlg((v) => ({ ...v, open: false, notes: "", busy: false }));
  }
  async function submitStatus() {
    try {
      setStatusDlg((v) => ({ ...v, busy: true }));
      const myId = getUserId();
      const res = await apiFetch(
        `/suppliers/${id}/documents/${statusDlg.docId}/status?devUserId=${encodeURIComponent(myId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: statusDlg.next, notes: statusDlg.notes || null }),
        }
      );
      if (!res?.ok) throw new Error(`HTTP ${res?.status}`);
      notify(toast, "success", `${statusDlg.next} successfully`);
      await loadDocs(1, docs.pageSize);
      loadAudit(); // NEW: rifresko audit kur verifiko/rezjektohet
      closeStatusModal();
    } catch (e) {
      console.error(e);
      notify(toast, "error", "Failed to update document status");
      setStatusDlg((v) => ({ ...v, busy: false }));
    }
  }

  // --- delete dokumenti ---
  function askDelete(docId) {
    setDelDocId(docId);
    setDelOpen(true);
  }
  async function doDelete() {
    try {
      const myId = getUserId();
      const res = await apiFetch(
        `/suppliers/${id}/documents/${delDocId}?devUserId=${encodeURIComponent(myId)}`,
        { method: "DELETE" }
      );
      if (res?.status === 204) {
        notify(toast, "success", "Document deleted");
        await loadDocs(1, docs.pageSize);
        loadAudit(); // NEW: rifresko audit pas fshirjes
      } else if (res?.status === 404) {
        notify(toast, "error", "Document not found");
      } else {
        throw new Error(`HTTP ${res?.status}`);
      }
    } catch (e) {
      console.error(e);
      notify(toast, "error", "Failed to delete document");
    } finally {
      setDelOpen(false);
      setDelDocId(null);
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      {/* Flash fallback banner */}
      {flash && (
        <div
          className={
            "rounded-xl px-3 py-2 text-sm shadow-sm ring-1 " +
            (flash.type === "success"
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
              : flash.type === "error"
              ? "bg-rose-50 text-rose-700 ring-rose-200"
              : "bg-amber-50 text-amber-700 ring-amber-200")
          }
        >
          {flash.text}
        </div>
      )}

      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => nav(-1)}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <>
              <button
                onClick={() => updateStatus("Approved")}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 hover:bg-emerald-100"
                title="Approve"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve
              </button>
              <button
                onClick={() => updateStatus("Rejected")}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-700 bg-rose-50 ring-1 ring-rose-200 hover:bg-rose-100"
                title="Reject"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
            </>
          )}

          {isAdmin && (
            <Link
              to={`/suppliers/${id}/edit`}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
              title="Edit"
            >
              <Pencil className="w-4 h-4" />
              Edit
            </Link>
          )}

          <Link
            to="/suppliers"
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white"
            style={{ background: "var(--brand-600)" }}
          >
            Back to list
          </Link>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-white w-10 h-10 grid place-items-center ring-1 ring-black/5 shadow-sm">
          <span className="text-[var(--brand-600)] text-lg">🏭</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{model?.name ?? "—"}</h1>
        </div>
        <div className="ml-auto">
          <StatusBadge status={model?.approvalStatus} />
        </div>
      </div>

      {/* Info card */}
      <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-4 text-sm text-[var(--muted)]">Loading…</div>
        ) : err ? (
          <div className="p-4 text-sm text-[var(--accent-attn)]">{err}</div>
        ) : !model ? (
          <div className="p-4 text-sm text-[var(--muted)]">Not found.</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
              <div className="space-y-2">
                <label className="block text-xs text-[var(--muted)]">Contact</label>
                <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10">{model.contactName || "—"}</div>

                <label className="block text-xs text-[var(--muted)]">Phone</label>
                <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10">{model.phone || "—"}</div>

                <label className="block text-xs text-[var(--muted)]">Email</label>
                <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10">{model.email || "—"}</div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-[var(--muted)]">Address</label>
                <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10">{model.address || "—"}</div>

                <label className="block text-xs text-[var(--muted)]">Company</label>
                <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10">
                  {model?.companyName ? (
                    <Link to={`/companies/${model.companyId}`} className="text-[var(--brand-700)] hover:underline">
                      {model.companyName}
                    </Link>
                  ) : (
                    "—"
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t">
              <label className="block text-xs text-[var(--muted)]">Notes</label>
              <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10">{model.notes || "—"}</div>
            </div>
          </>
        )}
      </section>

      {/* Documents */}
      <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-white/60 flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--brand-600)]" />
            <h3 className="font-semibold">Documents</h3>
          </div>
        </div>

        {/* Upload bar */}
        <div className="px-4 py-3 bg-white/60 border-b grid gap-2 md:grid-cols-[minmax(220px,1fr)_150px_180px_1fr_auto] items-center">
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept=".pdf,image/*"
              ref={fileRef}
              onChange={(e) => setUp((v) => ({ ...v, file: e.target.files?.[0] || null }))}
              className="text-sm"
            />
          </div>

          <UISoftSelect
  value={up.type}
  onChange={(id) => setUp((v) => ({ ...v, type: id }))}
  options={[
    { id: "GMP", label: "GMP" },
    { id: "ISO22000", label: "ISO 22000" },
    { id: "HACCP", label: "HACCP" },
    { id: "Other", label: "Other" },
  ]}
/>


          <input
            type="date"
            value={up.expiresOn}
            onChange={(e) => setUp((v) => ({ ...v, expiresOn: e.target.value }))}
            className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 shadow-sm focus:ring-2 focus:ring-[var(--brand-300)] text-sm"
          />
          <input
            placeholder="Notes…"
            value={up.notes}
            onChange={(e) => setUp((v) => ({ ...v, notes: e.target.value }))}
            className="rounded-xl bg-white px-3 py-2 ring-1 ring-black/10 shadow-sm focus:ring-2 focus:ring-[var(--brand-300)] text-sm"
          />
          <button
            onClick={doUpload}
            disabled={uploading || !up.file}
            className="rounded-xl px-3 py-2 text-sm text-white justify-self-end shadow-sm"
            style={{ background: "var(--brand-600)" }}
            title={up.file ? "Save document" : "Choose file first"}
          >
            {uploading ? "Saving…" : "Save"}
          </button>
        </div>

        {docs.loading ? (
          <div className="p-4 text-sm text-[var(--muted)]">Loading…</div>
        ) : docs.items.length === 0 ? (
          <div className="p-4 text-sm text-[var(--muted)]">No documents.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b">
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Expires</th>
                  <th className="px-3 py-2">Notes</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {docs.items.map((d) => (
                  <tr key={d.id} className="border-b last:border-none">
                    <td className="px-3 py-2">{d.typeName ?? d.type ?? "—"}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={d.status ?? d.statusName ?? "Pending"} />
                    </td>
                    <td className="px-3 py-2">{fmt(d.expiresOnUtc)}</td>
                    <td className="px-3 py-2">{d.notes ?? "—"}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-3 justify-end">
                        {d.fileUrl ? (
                          <a
                            href={toFileUrl(d.fileUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[var(--brand-700)] hover:underline inline-flex items-center gap-1"
                            title="Open"
                          >
                            <Eye className="w-4 h-4" />
                            <span className="hidden sm:inline">Open</span>
                          </a>
                        ) : (
                          <span className="text-[var(--muted)]">Open</span>
                        )}

                        {(isAdmin || isVerifier) && (
                          <>
                            <button
                              onClick={() => openStatusModal(d.id, "Verified")}
                              className="text-emerald-700 hover:underline"
                              title="Verify"
                            >
                              Verify
                            </button>
                            <button
                              onClick={() => openStatusModal(d.id, "Rejected")}
                              className="text-rose-700 hover:underline"
                              title="Reject"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {(isAdmin || isVerifier) && (
                          <button
                            onClick={() => askDelete(d.id)}
                            className="text-rose-600 hover:underline"
                            title="Delete"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pager */}
            <DocsPager docs={docs} onChange={(p, ps) => loadDocs(p, ps)} />
          </div>
        )}
      </section>

      {/* AUDIT logs - NEW */}
      <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-white/60 flex items-center justify-between">
          <h3 className="font-semibold">Recent activity (Audit)</h3>
          <button
            onClick={loadAudit}
            className="rounded-md px-2.5 py-1.5 text-xs ring-1 ring-black/10 bg-white hover:bg-black/5"
          >
            Refresh
          </button>
        </div>

        {aud.loading ? (
          <div className="p-4 text-sm text-[var(--muted)]">Loading…</div>
        ) : aud.err ? (
          <div className="p-4 text-sm text-[var(--accent-attn)]">{aud.err}</div>
        ) : aud.items.length === 0 ? (
          <div className="p-4 text-sm text-[var(--muted)]">No recent audit logs.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b">
                  <th className="px-3 py-2">When</th>
                  <th className="px-3 py-2">User</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Entity</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {aud.items.map((x, i) => (
                  <tr key={x.id ?? i} className="border-b last:border-none">
                    <td className="px-3 py-2">{fmtDateTime(x.createdAtUtc ?? x.createdAt ?? x.timestamp)}</td>
                    <td className="px-3 py-2">
                      {x.userName ?? x.user ?? x.actorName ?? (x.userId ? `#${x.userId}` : "—")}
                    </td>
                    <td className="px-3 py-2">{x.action ?? x.event ?? x.operation ?? "—"}</td>
                    <td className="px-3 py-2">
                      {(x.entityType ?? x.type ?? "—") +
                        (x.entityId ? ` #${x.entityId}` : x.entityKey ? ` ${x.entityKey}` : "")}
                    </td>
                    <td className="px-3 py-2">
                      {x.notes ??
                        x.description ??
                        (x.meta ? JSON.stringify(x.meta) : "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Verify/Reject */}
      {statusDlg.open && (
        <div className="fixed inset-0 bg-black/40 z-50 grid place-items-center">
          <div className="bg-white rounded-xl shadow-lg w-[min(560px,92vw)]">
            <div className="px-4 py-3 border-b">
              <h4 className="font-semibold">
                {statusDlg.next === "Verified" ? "Verify document" : "Reject document"}
              </h4>
            </div>
            <div className="p-4 space-y-3">
              <div className="text-sm">
                You are about to set this document to{" "}
                <b>{statusDlg.next === "Verified" ? "Verified" : "Rejected"}</b>.
              </div>
              <label className="block text-xs text-[var(--muted)]">Notes (optional)</label>
              <textarea
                rows={3}
                value={statusDlg.notes}
                onChange={(e) => setStatusDlg((v) => ({ ...v, notes: e.target.value }))}
                className="w-full rounded-md border px-3 py-2 text-sm"
                placeholder="Write a short note…"
              />
            </div>
            <div className="px-4 py-3 border-t flex items-center justify-end gap-2">
              <button
                onClick={closeStatusModal}
                disabled={statusDlg.busy}
                className="rounded-md px-3 py-1.5 text-sm ring-1 ring-black/10 bg-white hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                onClick={submitStatus}
                disabled={statusDlg.busy}
                className={
                  "rounded-md px-3 py-1.5 text-sm text-white " +
                  (statusDlg.next === "Verified" ? "bg-emerald-600" : "bg-rose-600")
                }
              >
                {statusDlg.busy ? "Saving…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete modal */}
      <ConfirmDialog
        open={delOpen}
        title="Delete document?"
        message="Are you sure you want to delete this document? This action cannot be undone."
        confirmText="Delete"
        onCancel={() => {
          setDelOpen(false);
          setDelDocId(null);
        }}
        onConfirm={doDelete}
      />
    </div>
  );
}

/* ---------- Pager ---------- */
function DocsPager({ docs, onChange }) {
  const pageCount = Math.max(1, Math.ceil(docs.total / Math.max(1, docs.pageSize)));
  const from = docs.total === 0 ? 0 : (docs.page - 1) * docs.pageSize + 1;
  const to = Math.min(docs.total, docs.page * docs.pageSize);

  return (
    <div className="flex items-center justify-between px-3 py-2">
      <div className="text-xs text-[var(--muted)]">
        Showing {from}-{to} of {docs.total}
      </div>
      <div className="flex items-center gap-2">
        <UISoftSelect
  className="w-[120px] [&>button]:h-8 [&>button]:text-xs"
  value={String(docs.pageSize)}
  onChange={(id) => onChange(1, Number(id))}
  options={[5, 10, 20, 50].map((n) => ({ id: String(n), label: `${n} / page` }))}
 />

        <button
          className="rounded-md px-2 py-1 text-xs ring-1 ring-black/10 bg-white disabled:opacity-50"
          onClick={() => onChange(Math.max(1, docs.page - 1), docs.pageSize)}
          disabled={docs.page <= 1}
        >
          Prev
        </button>
        <span className="text-xs">
          {docs.page} / {pageCount}
        </span>
        <button
          className="rounded-md px-2 py-1 text-xs ring-1 ring-black/10 bg-white disabled:opacity-50"
          onClick={() => onChange(Math.min(pageCount, docs.page + 1), docs.pageSize)}
          disabled={docs.page >= pageCount}
        >
          Next
        </button>
      </div>
    </div>
  );
}