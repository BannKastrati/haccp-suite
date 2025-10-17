// src/pages/PeopleCreatePage.jsx
import React, { useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Save, Copy, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "../ui/Toaster.jsx";

const API_BASE = import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api";

function pickToken() {
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    if (me?.jwt) return me.jwt;
    if (me?.token) return me.token;
  } catch {}
  return localStorage.getItem("token") || localStorage.getItem("jwt") || "";
}

export default function PeopleCreatePage() {
  const nav = useNavigate();
  const toast = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [tempPassword, setTempPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // modal pas suksesit
  const [showModal, setShowModal] = useState(false);
  const [createdId, setCreatedId] = useState(null);
  const [shownPassword, setShownPassword] = useState("");

  const token = useMemo(() => pickToken(), []);
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  function validate() {
    const name = fullName.trim();
    const mail = email.trim();
    if (!name) return "Full name is required.";
    if (!mail) return "Email is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return "Please provide a valid email.";
    if (tempPassword && tempPassword.length < 6)
      return "Temporary password must be at least 6 characters.";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErr("");
    const v = validate();
    if (v) {
      setErr(v);
      return;
    }

    setLoading(true);
    try {
      const body = {
        fullName: fullName.trim(),
        email: email.trim(),
        tempPassword: tempPassword.trim() || null, // bosh → auto-gjenerohet
      };

      const res = await fetch(`${API_BASE}/CompanyUsers`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "Create failed.");
      }

      const data = await res.json(); // { id, tempPassword }
      setCreatedId(data?.id ?? null);
      setShownPassword(data?.tempPassword || body.tempPassword || "");
      setShowModal(true);

      toast.push({
        title: "Person created",
        description: body.fullName,
        variant: "success",
      });

      // reset form
      setFullName("");
      setEmail("");
      setTempPassword("");
    } catch (e) {
      const msg = e?.message || "Create failed.";
      setErr(msg);
      toast.push({ title: "Create failed", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  function copyPwd() {
    if (!shownPassword) return;
    navigator.clipboard.writeText(shownPassword).then(() => {
      toast.push({ title: "Copied", description: "Temporary password copied.", variant: "success" });
    });
  }

  return (
    <div className="px-2">
      {/* Qendrim horizontal (dhe vertikal në md+) */}
      <div className="min-h-[calc(100vh-7rem)] flex items-start md:items-center">
        <div className="w-full max-w-2xl mx-auto space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link
                to="/people"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Link>
              <div>
                <h1 className="text-xl font-semibold">Add Person</h1>
                <p className="text-sm text-[var(--muted)]">
                  Create an Operator for your company. Leave the password empty to auto-generate.
                </p>
              </div>
            </div>
          </div>

          {/* Card e formës */}
          <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm p-4 md:p-5">
            <form onSubmit={handleSubmit} className="grid gap-4">
              {/* Error banner */}
              {err && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5" />
                  <div>{err}</div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Full name <span className="text-rose-600">*</span>
                </label>
                <input
                  className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Ardit Gashi"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Email <span className="text-rose-600">*</span>
                </label>
                <input
                  type="email"
                  className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="person@yourcompany.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Temporary password <span className="text-[var(--muted)] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  placeholder="Leave empty to auto-generate"
                />
              </div>

              <div className="text-sm text-[var(--muted)]">
                Role: <span className="font-medium text-gray-900">Operator</span> (default)
              </div>

              <div className="mt-2 flex items-center gap-3">
                <Link
                  to="/people"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm bg-[var(--brand-600)] hover:bg-[var(--brand-700)] disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {loading ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      {/* Success modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-5 ring-1 ring-black/10 shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-semibold">Person created</h2>
            </div>

            <p className="text-sm text-gray-600 mb-3">
              Share the temporary password with the user. They should change it on first login.
            </p>

            <div className="rounded-xl bg-gray-50 ring-1 ring-gray-200 p-3 flex items-center justify-between">
              <code className="text-sm">{shownPassword || "—"}</code>
              <button
                type="button"
                onClick={copyPwd}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
              >
                <Copy className="w-4 h-4" />
                Copy
              </button>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => nav("/people")}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm bg-[var(--brand-600)] hover:bg-[var(--brand-700)]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
