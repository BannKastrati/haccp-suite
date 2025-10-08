import { useEffect, useState } from "react";
import { createUser, listUsers } from "../services/usersService.js";

export default function AdminUsersPage() {
  const [form, setForm] = useState({ email: "", displayName: "", role: "Verifier", companyId: "", password: "" });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  async function refresh() {
    setLoading(true);
    try { setRows(await listUsers()); } finally { setLoading(false); }
  }

  useEffect(() => { refresh(); }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    const payload = {
      email: form.email.trim(),
      displayName: form.displayName.trim() || null,
      role: form.role,
      companyId: form.role === "Operator" && form.companyId !== "" ? Number(form.companyId) : null,
      password: form.password.trim() || null,
    };
    try {
      const res = await createUser(payload);
      const temp = res?.tempPassword ? `  (temp password: ${res.tempPassword})` : "";
      setMsg(`Created user ${res.user.email}${temp}`);
      setForm({ email: "", displayName: "", role: "Verifier", companyId: "", password: "" });
      refresh();
    } catch (err) {
      setMsg(String(err?.message || err));
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">User Management</h1>

      <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-6 gap-3 bg-white p-4 rounded-2xl shadow ring-1 ring-black/5">
        <input className="border rounded px-3 py-2 md:col-span-2" placeholder="Email" type="email"
               value={form.email} onChange={e => setForm(s => ({ ...s, email: e.target.value }))} required />
        <input className="border rounded px-3 py-2 md:col-span-2" placeholder="Display name (optional)"
               value={form.displayName} onChange={e => setForm(s => ({ ...s, displayName: e.target.value }))} />

        <select className="border rounded px-3 py-2 md:col-span-1"
                value={form.role} onChange={e => setForm(s => ({ ...s, role: e.target.value }))}>
          <option>Verifier</option>
          <option>Operator</option>
          <option>Admin</option>
        </select>

        <input className="border rounded px-3 py-2 md:col-span-1" placeholder="CompanyId (for Operator)"
               value={form.companyId} onChange={e => setForm(s => ({ ...s, companyId: e.target.value }))} disabled={form.role !== "Operator"} />

        <input className="border rounded px-3 py-2 md:col-span-3" placeholder="Password (optional)"
               value={form.password} onChange={e => setForm(s => ({ ...s, password: e.target.value }))} />
        <button className="rounded-2xl px-4 py-2 bg-black text-white md:col-span-1">Create</button>

        {msg && <div className="md:col-span-6 text-sm text-[var(--muted)]">{msg}</div>}
      </form>

      <div className="bg-white p-4 rounded-2xl shadow ring-1 ring-black/5 overflow-x-auto">
        {loading ? (
          <div className="text-sm text-[var(--muted)] p-2">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="text-sm text-[var(--muted)] p-2">No users yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)] border-b">
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2">Company</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(u => (
                <tr key={u.id} className="border-b last:border-none">
                  <td className="py-2 pr-3">{u.email}</td>
                  <td className="py-2 pr-3">{u.displayName ?? "—"}</td>
                  <td className="py-2 pr-3">{u.role}</td>
                  <td className="py-2">{u.companyId ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
