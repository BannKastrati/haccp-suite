// src/pages/PeopleListPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  PlusCircle,
  RefreshCcw,
  Lock,
  Unlock,
  KeySquare,
  Search,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import SoftSelect from "../ui/SoftSelect.jsx";
import { useToast } from "../ui/Toaster.jsx";
import { listPeople, resetPassword, setUserActive } from "../services/peopleService.js";

const ROLE_OPTS = [
  { id: "", label: "All roles" },
  { id: "operator", label: "Operator" },
  { id: "verifier", label: "Verifier" },
  { id: "companyadmin", label: "Company Admin" },
];

const STATUS_OPTS = [
  { id: "", label: "All statuses" },
  { id: "active", label: "Active" },
  { id: "disabled", label: "Disabled" },
];

export default function PeopleListPage() {
  const toast = useToast();

  const [q, setQ] = useState("");
  const [roleOpt, setRoleOpt] = useState(ROLE_OPTS[0]);
  const [statusOpt, setStatusOpt] = useState(STATUS_OPTS[0]);

  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // modal për reset password
  const [pwdModal, setPwdModal] = useState({ open: false, email: "", tempPassword: "" });

  const role = roleOpt?.id ?? "";
  const status = statusOpt?.id ?? "";

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      // i dërgojmë edhe rolin/statusin nëse backend-i i mbështet
      const data = await listPeople({ search: q.trim(), role, status, page, pageSize });
      setRows(Array.isArray(data.items) ? data.items : []);
      setTotal(typeof data.total === "number" ? data.total : (data.items?.length ?? 0));
    } catch (e) {
      setErr(e?.message || "Failed to load people.");
    } finally {
      setLoading(false);
    }
  };

  // debounce i thjeshtë për search/filters
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      load();
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, role, status]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  async function onResetPassword(user) {
    try {
      const res = await resetPassword(user.id);
      setPwdModal({
        open: true,
        email: user.email,
        tempPassword: res?.tempPassword || "",
      });
    } catch (e) {
      toast.push({
        title: "Reset failed",
        description: e?.message || "Error",
        variant: "error",
      });
    }
  }

  async function onToggleActive(user) {
    try {
      const res = await setUserActive(user.id, !(user.isActive ?? true));
      toast.push({
        title: res?.isActive ? "User activated" : "User disabled",
        description: user.email,
        variant: "success",
      });
      load();
    } catch (e) {
      toast.push({
        title: "Update failed",
        description: e?.message || "Error",
        variant: "error",
      });
    }
  }

  return (
    <div className="space-y-4">
      {/* Header + actions */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">People</h1>
        <Link
          to="/people/new"
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm bg-[var(--brand-600)] hover:bg-[var(--brand-700)]"
        >
          <PlusCircle className="w-4 h-4" />
          Add Person
        </Link>
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl ring-1 ring-black/5 bg-white px-3 py-2">
          <Search className="w-4 h-4 text-[var(--muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or email…"
            className="outline-none text-sm w-64"
          />
        </div>

        <SoftSelect
          options={ROLE_OPTS}
          value={roleOpt}
          onChange={setRoleOpt}
          labelKey="label"
          valueKey="id"
          className="w-44"
          menuClassName="z-40 rounded-lg border border-gray-200 shadow-lg bg-white"
          optionClassName="px-3 py-2 text-sm ui-active:bg-indigo-50 ui-selected:bg-indigo-100"
        />

        <SoftSelect
          options={STATUS_OPTS}
          value={statusOpt}
          onChange={setStatusOpt}
          labelKey="label"
          valueKey="id"
          className="w-44"
          menuClassName="z-40 rounded-lg border border-gray-200 shadow-lg bg-white"
          optionClassName="px-3 py-2 text-sm ui-active:bg-indigo-50 ui-selected:bg-indigo-100"
        />

        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm bg-white ring-1 ring-black/5 shadow-sm hover:bg-black/5"
          title="Refresh"
        >
          <RefreshCcw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Error banner (optional) */}
      {err && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
          {err}
        </div>
      )}

      {/* Table */}
      <section className="rounded-2xl bg-white ring-1 ring-black/5 shadow-sm overflow-hidden">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-[var(--muted)]">
              <th className="px-3 py-2 border-b">Name</th>
              <th className="px-3 py-2 border-b">Email</th>
              <th className="px-3 py-2 border-b">Role</th>
              <th className="px-3 py-2 border-b">Status</th>
              <th className="px-3 py-2 border-b w-56">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-[var(--muted)]">
                  Loading…
                </td>
              </tr>
            )}

            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-[var(--muted)]">
                  No people yet.
                </td>
              </tr>
            )}

            {!loading &&
              rows.map((u) => {
                const isActive = u.isActive ?? true;
                const roleName =
                  (u.roleName || u.role || "")
                    .toString()
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (c) => c.toUpperCase()) || "Operator";

                return (
                  <tr key={u.id} className="align-middle">
                    <td className="px-3 py-2 border-b">{u.fullName || u.displayName || "—"}</td>
                    <td className="px-3 py-2 border-b">{u.email}</td>
                    <td className="px-3 py-2 border-b">{roleName}</td>
                    <td className="px-3 py-2 border-b">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1 bg-emerald-50 text-emerald-700 ring-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1 bg-rose-50 text-rose-700 ring-rose-200">
                          <XCircle className="w-3.5 h-3.5" />
                          Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 border-b">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => onResetPassword(u)}
                          className="inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs bg-white ring-1 ring-black/5 shadow-sm hover:bg-black/5"
                          title="Reset password"
                        >
                          <KeySquare className="w-4 h-4" />
                          Reset password
                        </button>
                        {isActive ? (
                          <button
                            onClick={() => onToggleActive(u)}
                            className="inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs bg-white ring-1 ring-black/5 shadow-sm hover:bg-black/5"
                            title="Disable"
                          >
                            <Lock className="w-4 h-4" />
                            Disable
                          </button>
                        ) : (
                          <button
                            onClick={() => onToggleActive(u)}
                            className="inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs bg-white ring-1 ring-black/5 shadow-sm hover:bg-black/5"
                            title="Enable"
                          >
                            <Unlock className="w-4 h-4" />
                            Enable
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </section>

      {/* Pagination e thjeshtë */}
      <div className="flex items-center justify-between text-sm">
        <div>
          Page {page} / {totalPages} &middot; {total} total
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-xl px-3 py-1.5 ring-1 ring-black/10 bg-white hover:bg-black/5 disabled:opacity-50"
            disabled={page <= 1}
          >
            Prev
          </button>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-xl px-3 py-1.5 ring-1 ring-black/10 bg-white hover:bg-black/5 disabled:opacity-50"
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {/* Modal reset password */}
      {pwdModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setPwdModal({ open: false })} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-5 ring-1 ring-black/10 shadow-xl">
            <h3 className="text-base font-semibold mb-2">Temporary password</h3>
            <p className="text-sm text-[var(--muted)] mb-3">{pwdModal.email}</p>

            <div className="rounded-xl bg-gray-50 ring-1 ring-gray-200 p-3 flex items-center justify-between">
              <code className="text-sm">{pwdModal.tempPassword || "—"}</code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(pwdModal.tempPassword || "");
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
              >
                Copy
              </button>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setPwdModal({ open: false })}
                className="rounded-xl px-3 py-2 text-sm ring-1 ring-black/5 bg-white hover:bg-black/5"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
