// src/pages/TemplateEditPage.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import SoftSelect from "../ui/SoftSelect.jsx";

/* ---------------- basics (self-contained fetch) ---------------- */

const API_BASE = import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api";

function pickToken() {
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    if (me?.jwt) return me.jwt;
    if (me?.token) return me.token;
  } catch {}
  return localStorage.getItem("token") || localStorage.getItem("jwt") || "";
}

async function apiGetTemplate(id, headers) {
  const res = await fetch(`${API_BASE}/ChecklistTemplates/${id}`, { headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function apiCreateTemplate(payload, headers) {
  const res = await fetch(`${API_BASE}/ChecklistTemplates`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json(); // usually returns new id
}

async function apiUpdateTemplate(id, payload, headers) {
  const res = await fetch(`${API_BASE}/ChecklistTemplates/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
}

async function apiDeleteTemplate(id, headers) {
  const res = await fetch(`${API_BASE}/ChecklistTemplates/${id}`, {
    method: "DELETE",
    headers,
  });
  if (!res.ok) throw new Error(await res.text());
}

/* ---------------- page ---------------- */

export default function TemplateEditPage() {
  const { id } = useParams(); // /templates/:id/edit => id, /templates/new => no id
  const isNew = !id;
  const nav = useNavigate();

  const [model, setModel] = useState({
    id: 0,
    companyId: 1,
    name: "",
    description: "",
    isActive: true,
    items: [],
  });

  // UI-only meta (for now)
  const [frequency, setFrequency] = useState("Daily");
  const [timeOfDay, setTimeOfDay] = useState("09:00:00");
  const [assignedRole, setAssignedRole] = useState("Operator");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const token = pickToken();
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        setMsg("");

        if (isNew) {
          if (alive) setModel((m) => ({ ...m, id: 0, items: [] }));
        } else {
          const data = await apiGetTemplate(id, authHeader);
          if (!alive) return;

          setModel({
            id: data.id,
            companyId: data.companyId ?? 1,
            name: data.name ?? "",
            description: data.description ?? "",
            isActive: data.isActive ?? true,
            items: Array.isArray(data.items) ? data.items : [],
          });

          // Defaults for UI-only fields
          setFrequency("Daily");
          setTimeOfDay("09:00:00");
          setAssignedRole("Operator");
        }
      } catch (e) {
        console.error(e);
        if (alive) setErr("Failed to load template.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  // ----- Items helpers -----
  function nextOrder() {
    const max = (model.items || []).reduce((m, it) => Math.max(m, it.order || 0), 0);
    return max + 1;
  }

  function addItem() {
    const item = { id: 0, order: nextOrder(), text: "" };
    setModel((m) => ({ ...m, items: [...(m.items || []), item] }));
  }

  function updateItem(idx, patch) {
    setModel((m) => {
      const items = [...(m.items || [])];
      items[idx] = { ...items[idx], ...patch };
      return { ...m, items };
    });
  }

  function moveItem(idx, dir) {
    setModel((m) => {
      const items = [...(m.items || [])];
      const j = idx + dir;
      if (j < 0 || j >= items.length) return m;
      [items[idx], items[j]] = [items[j], items[idx]];
      items.forEach((it, k) => (it.order = k + 1));
      return { ...m, items };
    });
  }

  function removeItem(idx) {
    setModel((m) => {
      const items = [...(m.items || [])];
      items.splice(idx, 1);
      items.forEach((it, k) => (it.order = k + 1));
      return { ...m, items };
    });
  }

  async function onSave() {
    try {
      setSaving(true);
      setErr("");
      setMsg("");

      const payload = {
        name: model.name?.trim() ?? "",
        description: model.description?.trim() ?? "",
        isActive: !!model.isActive,
        companyId: model.companyId ?? 1,
        items: (Array.isArray(model.items) ? [...model.items] : [])
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map((it) => ({
            id: it.id || 0,
            order: it.order || 0,
            text: (it.text || "").trim(),
          })),
      };

      if (isNew) {
        const newId = await apiCreateTemplate(payload, authHeader);
        setMsg("Template created.");
        if (typeof newId === "number") nav(`/templates/${newId}/edit`, { replace: true });
        else nav("/templates", { replace: true });
      } else {
        await apiUpdateTemplate(model.id, payload, authHeader);
        setMsg("Template saved.");
      }
    } catch (e) {
      console.error(e);
      setErr("Save failed.");
    } finally {
      setSaving(false);
      setTimeout(() => setMsg(""), 2000);
    }
  }

  async function onDelete() {
    if (isNew) return;
    if (!window.confirm("Delete this template?")) return;
    try {
      setSaving(true);
      await apiDeleteTemplate(model.id, authHeader);
      nav("/templates", { replace: true });
    } catch (e) {
      console.error(e);
      setErr("Delete failed.");
    } finally {
      setSaving(false);
    }
  }

  /* Dropdown options for SoftSelect */
  const freqOptions = [
    { id: "Daily", label: "Daily" },
    { id: "Weekly", label: "Weekly" },
    { id: "Monthly", label: "Monthly" },
  ];
  const roleOptions = [
    { id: "Operator", label: "Operator" },
    { id: "Verifier", label: "Verifier" },
    { id: "Admin", label: "Admin" },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => nav(-1)}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">
            {isNew ? "Create Template" : "Edit Template"}
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Define how this checklist template appears and behaves.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isNew && (
            <button
              onClick={onDelete}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-600 bg-white ring-1 ring-rose-200 shadow-sm hover:bg-rose-50 disabled:opacity-50"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          )}
          <button
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm disabled:opacity-50"
            style={{ background: "var(--brand-600)" }}
            title="Save"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        </div>
      </div>

      {/* Alerts */}
      {err && (
        <div className="rounded-xl ring-1 ring-rose-200 bg-rose-50 px-3 py-2 text-rose-700 shadow-sm">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded-xl ring-1 ring-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700 shadow-sm">
          {msg}
        </div>
      )}

      {/* Form card */}
      <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm p-4 md:p-5">
        {loading ? (
          <div className="text-sm text-[var(--muted)]">Loading…</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <label className="block text-sm font-normal text-gray-600">
                  Name
                  <input
                    value={model.name}
                    onChange={(e) => setModel((m) => ({ ...m, name: e.target.value }))}
                    className="mt-1 w-full rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10 placeholder-gray-400 font-normal text-gray-700"
                    placeholder="e.g. Daily Kitchen Check"
                  />
                </label>

                <label className="block text-sm font-normal text-gray-600">
                  Description
                  <input
                    value={model.description}
                    onChange={(e) => setModel((m) => ({ ...m, description: e.target.value }))}
                    className="mt-1 w-full rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10 placeholder-gray-400 font-normal text-gray-700"
                    placeholder="Short summary"
                  />
                </label>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    id="active"
                    type="checkbox"
                    checked={!!model.isActive}
                    onChange={(e) => setModel((m) => ({ ...m, isActive: e.target.checked }))}
                    className="h-4 w-4"
                  />
                  <label htmlFor="active" className="text-sm text-gray-700">
                    Active
                  </label>
                </div>
              </div>

              <div className="space-y-3">
                {/* Optional meta – UI only for now */}
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-normal text-gray-600">
                    Frequency
                    <div className="mt-1">
                      <SoftSelect
                        value={String(frequency)}
                        onChange={(id) => setFrequency(String(id))}
                        options={freqOptions}
                      />
                    </div>
                  </label>

                  <label className="block text-sm font-normal text-gray-600">
                    Time of day
                    <input
                      value={timeOfDay}
                      onChange={(e) => setTimeOfDay(e.target.value)}
                      placeholder="HH:mm:ss"
                      className="mt-1 w-full rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10 placeholder-gray-400 font-normal text-gray-700"
                    />
                  </label>
                </div>

                <label className="block text-sm font-normal text-gray-600">
                  Assigned Role
                  <div className="mt-1">
                    <SoftSelect
                      value={String(assignedRole)}
                      onChange={(id) => setAssignedRole(String(id))}
                      options={roleOptions}
                    />
                  </div>
                </label>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Items card */}
      <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm p-4 md:p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-semibold">Items</h3>
            <p className="text-sm text-[var(--muted)]">Add the questions shown to the operator.</p>
          </div>
          <button
            onClick={addItem}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm"
            style={{ background: "var(--brand-600)" }}
          >
            + Add Item
          </button>
        </div>

        {(model.items || []).length === 0 ? (
          <div className="text-sm text-[var(--muted)]">No items yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm bg-white rounded-xl ring-1 ring-black/5 overflow-hidden">
              <thead>
                <tr className="text-left text-[var(--muted)]">
                  <th className="px-3 py-2 border-b w-16">#</th>
                  <th className="px-3 py-2 border-b">Question text</th>
                  <th className="px-3 py-2 border-b w-40">Actions</th>
                </tr>
              </thead>
              <tbody>
                {[...(model.items || [])]
                  .sort((a, b) => (a.order || 0) - (b.order || 0))
                  .map((it, idx) => (
                    <tr key={`${it.id}-${idx}`} className="align-top hover:bg-black/5">
                      <td className="px-3 py-2 border-b">{it.order ?? idx + 1}</td>
                      <td className="px-3 py-2 border-b">
                        <input
                          value={it.text || ""}
                          onChange={(e) => updateItem(idx, { text: e.target.value })}
                          placeholder="Write the question shown to the user"
                          className="w-full rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10 placeholder-gray-400 font-normal text-gray-700"
                        />
                      </td>
                      <td className="px-3 py-2 border-b">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => moveItem(idx, -1)}
                            className="px-2 py-1 rounded-lg ring-1 ring-black/10 bg-white hover:bg-black/5 disabled:opacity-50"
                            disabled={idx === 0}
                            title="Move up"
                          >
                            ↑
                          </button>
                          <button
                            onClick={() => moveItem(idx, +1)}
                            className="px-2 py-1 rounded-lg ring-1 ring-black/10 bg-white hover:bg-black/5 disabled:opacity-50"
                            disabled={idx === (model.items?.length || 1) - 1}
                            title="Move down"
                          >
                            ↓
                          </button>
                          <button
                            onClick={() => removeItem(idx)}
                            className="px-2 py-1 rounded-lg ring-1 ring-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                            title="Remove"
                          >
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Sticky footer actions */}
      <div className="flex justify-end gap-2">
        <button
          onClick={() => nav("/templates")}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/5 shadow-sm hover:bg-black/5"
        >
          Cancel
        </button>
        <button
          onClick={onSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm disabled:opacity-50"
          style={{ background: "var(--brand-600)" }}
        >
          <Save className="w-4 h-4" />
          Save
        </button>
      </div>
    </div>
  );
}
