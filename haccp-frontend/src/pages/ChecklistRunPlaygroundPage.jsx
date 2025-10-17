// src/pages/ChecklistRunPlaygroundPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Play, RefreshCw, Send } from "lucide-react";
import SoftSelect from "../ui/SoftSelect.jsx";

const API_BASE =
  import.meta?.env?.VITE_API_BASE || "https://localhost:7053/api";

function pickToken() {
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    if (me?.jwt) return me.jwt;
    if (me?.token) return me.token;
  } catch {}
  return localStorage.getItem("token") || localStorage.getItem("jwt") || "";
}

// 0=YesNo, 1=Number, 2=Text (target mapping në UI)
const QTYPE = { YesNo: 0, Number: 1, Text: 2 };

/** Normalizon vlerat e llojit që vijnë nga API (numra ose stringje). */
function normalizeType(t) {
  if (t == null) return "text";
  // nëse vjen numër (ose string numerik)
  const n = Number(t);
  if (!Number.isNaN(n)) {
    if (n === 0) return "yesno";
    if (n === 1) return "number";
    if (n === 2) return "text";
  }
  // nëse vjen string
  const s = String(t).toLowerCase();
  if (s.includes("yes") || s.includes("yn") || s.includes("boolean")) return "yesno";
  if (s.includes("num") || s.includes("temp") || s === "number") return "number";
  if (s.includes("text") || s.includes("free") || s.includes("note")) return "text";
  // fallback
  return "text";
}

/** Lexon shënimin nga SelectedOptionsJson ose e kthen siç është. */
function parseNote(noteOrJson) {
  if (!noteOrJson) return "";
  try {
    const v = JSON.parse(noteOrJson);
    if (typeof v === "string") return v;
    if (v?.text) return v.text;
    if (v?.note) return v.note;
    return noteOrJson;
  } catch {
    return noteOrJson;
  }
}

export default function ChecklistRunPlaygroundPage() {
  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState(""); // SoftSelect value

  const [run, setRun] = useState(null);
  const [template, setTemplate] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const [token] = useState(pickToken());
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
  const notify = (t) => setMsg(t);

  // Build SoftSelect options
  const templateOptions = useMemo(
    () =>
      [{ id: "", label: templates.length ? "Choose a template…" : "No templates" }].concat(
        (templates || []).map((t) => ({ id: String(t.id), label: t.name }))
      ),
    [templates]
  );

  // Load active templates for dropdown
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/ChecklistTemplates?onlyActive=true`, {
          headers: { ...authHeader },
        });
        if (!res.ok) return;
        const data = (await res.json()) || [];
        setTemplates(data);
        if (!templateId && data.length) setTemplateId(String(data[0].id));
      } catch {}
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Quick meta map: { templateItemId: { kind,isRequired,min,max,text } }
  const metaByTplItemId = useMemo(() => {
    const map = {};
    for (const it of template?.items || []) {
      map[it.id] = {
        kind: normalizeType(it.type),
        isRequired: !!it.isRequired,
        min: typeof it.minValue === "number" ? it.minValue : undefined,
        max: typeof it.maxValue === "number" ? it.maxValue : undefined,
        text: it.text,
      };
    }
    return map;
  }, [template]);

  const getRun = async (id) => {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/ChecklistRuns/${id}`, {
        headers: { ...authHeader },
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setRun(data);

      // init empty answers using template item id
      const init = {};
      (data.items ?? []).forEach((it) => {
        const qid = it.checklistTemplateItemId;
        if (qid != null) init[qid] = { value: "", note: "", isCompliant: true };
      });
      setAnswers(init);

      // load template (for types/min/max/required)
      if (data.templateId) {
        const tRes = await fetch(`${API_BASE}/ChecklistTemplates/${data.templateId}`, {
          headers: { ...authHeader },
        });
        if (tRes.ok) setTemplate(await tRes.json());
      }
    } catch (e) {
      notify(String(e));
    } finally {
      setLoading(false);
    }
  };

  const startRun = async () => {
    if (!templateId) {
      notify("Please select a template.");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const body = { templateId: Number(templateId) }; // companyId vendoset nga API
      const res = await fetch(`${API_BASE}/ChecklistRuns/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      await getRun(data.id);
      notify("Run started.");
    } catch (e) {
      notify(String(e));
    } finally {
      setLoading(false);
    }
  };

  // Auto-calc compliance for Number (min/max)
  const recomputeCompliance = (qid, value) => {
    const meta = metaByTplItemId[qid];
    if (!meta) return true;
    if (meta.kind === "number" && value !== "") {
      const n = Number(value);
      if (!isNaN(n)) {
        if (typeof meta.min === "number" && n < meta.min) return false;
        if (typeof meta.max === "number" && n > meta.max) return false;
      }
    }
    return answers[qid]?.isCompliant ?? true;
  };

  const handleAnsChange = (qid, field, value) => {
    setAnswers((prev) => {
      const next = { ...(prev[qid] || {}), [field]: value };
      if (field === "value") next.isCompliant = recomputeCompliance(qid, value);
      return { ...prev, [qid]: next };
    });
  };

  const submitRun = async () => {
    if (!run) return;
    setLoading(true);
    setMsg("");

    // Simple required validation
    const missing = [];
    for (const it of run.items ?? []) {
      const qid = it.checklistTemplateItemId;
      const meta = metaByTplItemId[qid];
      if (meta?.isRequired) {
        const v = answers[qid]?.value ?? "";
        if (String(v).trim() === "") missing.push(meta.text || it.text || `#${qid}`);
      }
    }
    if (missing.length) {
      setLoading(false);
      notify(`Please fill required fields: ${missing.join(", ")}`);
      return;
    }

    try {
      const payload = Object.entries(answers).map(([questionId, a]) => ({
        questionId: Number(questionId),
        value: (a.value ?? "").toString(),
        note: a.note || null,
        photoUrl: null,
        isCompliant: a.isCompliant ?? true,
      }));

      const res = await fetch(`${API_BASE}/ChecklistRuns/${run.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setRun(data);
      notify("Run submitted.");
    } catch (e) {
      notify(String(e));
    } finally {
      setLoading(false);
    }
  };

  // ---- read-only UI when Completed ----
  const isCompleted = String(run?.status).toLowerCase() === "completed";

  const StatusBadge = ({ status }) => {
    const done = String(status).toLowerCase() === "completed";
    return (
      <span
        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
          done
            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
            : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
        }`}
      >
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Checklist Playground</h1>
          <p className="text-sm text-[var(--muted)]">
            Start a run from a template, enter answers, then submit.
          </p>
        </div>
        {run && (
          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => getRun(run.id)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm bg-white ring-1 ring-black/5 shadow-sm hover:bg-[var(--brand-50)]"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>

            {!isCompleted && (
              <button
                onClick={submitRun}
                disabled={loading || (run.items ?? []).length === 0}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm bg-[var(--brand-500)] hover:bg-[var(--brand-600)]"
                title="Submit Run"
              >
                <Send className="w-4 h-4" />
                Submit Run
              </button>
            )}
          </div>
        )}
      </div>

      {/* Card: Start */}
      <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm p-4 md:p-5">
        <div className="flex items-end gap-3 max-w-xl">
          <div className="flex-1">
            <label className="block text-sm font-medium mb-1">Template</label>
            <SoftSelect
              value={templateId}
              onChange={(val) =>
                setTemplateId(
                  typeof val === "string" ? val : String(val?.id ?? val ?? "")
                )
              }
              options={templateOptions}
              menuClassName="min-w-[18rem]"
              className="w-full"
            />
          </div>

          <button
            onClick={startRun}
            disabled={loading || !templateId}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm bg-[var(--brand-600)] hover:bg-[var(--brand-700)] disabled:opacity-60"
            title="Start Run"
          >
            <Play className="w-4 h-4" />
            Start Run
          </button>

          {run && (
            <button
              onClick={() => getRun(run.id)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm bg-white ring-1 ring-black/5 shadow-sm hover:bg-[var(--brand-50)]"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          )}
        </div>

        {msg && (
          <div className="mt-3 rounded-xl bg-[var(--brand-50)] text-[var(--brand-900)] ring-1 ring-[var(--brand-200)] px-3 py-2 text-sm">
            {msg}
          </div>
        )}
      </section>

      {/* Card: Active Run */}
      {run && (
        <section className="rounded-2xl bg-[var(--card)] ring-1 ring-black/5 shadow-sm">
          <div className="px-4 md:px-5 pt-4 md:pt-5 pb-3 border-b border-black/5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-[var(--muted)]">Run #{run.id}</div>
                <h3 className="text-base font-semibold">{run.name}</h3>
              </div>
              <StatusBadge status={run.status} />
            </div>
          </div>

          <div className="p-4 md:p-5">
            {/* Summary (pas Start/Submit) */}
            {typeof run?.compliancePercent === "number" && (
              <div className="mb-4 flex items-center gap-3">
                <div className="relative h-2 w-56 rounded-full bg-gray-200">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-emerald-500"
                    style={{ width: `${run.compliancePercent}%` }}
                  />
                </div>
                <span className="text-sm font-medium">{run.compliancePercent}% compliant</span>
              </div>
            )}

            {Array.isArray(run?.nonCompliances) && run.nonCompliances.length > 0 && (
              <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-3">
                <div className="text-sm font-medium text-rose-800 mb-2">Non-compliances</div>
                <ul className="space-y-2 text-sm text-rose-900">
                  {run.nonCompliances.map((n, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="min-w-5 text-xs text-rose-700">#{n.order}</span>
                      <div>
                        <div className="font-medium">{n.text}</div>
                        {n.noteOrJson && (
                          <div className="text-xs opacity-90">{parseNote(n.noteOrJson)}</div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(run.items ?? []).length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No items.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-[var(--muted)]">
                      <th className="px-3 py-2 border-b">Question</th>
                      <th className="px-3 py-2 border-b">Value</th>
                      <th className="px-3 py-2 border-b">Note</th>
                      <th className="px-3 py-2 border-b">Compliant</th>
                    </tr>
                  </thead>
                  <tbody>
                    {run.items.map((it) => {
                      const qid = it.checklistTemplateItemId;
                      const a = answers[qid] || {};
                      const meta = metaByTplItemId[qid];
                      const kind = meta?.kind || "text"; // fallback gjithmonë text

                      return (
                        <tr key={it.id} className="align-top">
                          <td className="px-3 py-2">
                            <div className="font-medium">{it.text}</div>
                            {kind === "number" &&
                              (typeof meta?.min === "number" || typeof meta?.max === "number") && (
                                <div className="text-xs text-[var(--muted)] mt-0.5">
                                  {typeof meta?.min === "number" ? `min ${meta.min}` : ""}
                                  {typeof meta?.min === "number" && typeof meta?.max === "number" ? " · " : ""}
                                  {typeof meta?.max === "number" ? `max ${meta.max}` : ""}
                                </div>
                              )}
                            {meta?.isRequired && (
                              <div className="text-[10px] text-rose-600 mt-0.5">required</div>
                            )}
                          </td>

                          {/* Value input by normalized type (fallback: textarea) */}
                          <td className="px-3 py-2 w-[360px]">
                            {kind === "yesno" ? (
                              <label className="inline-flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={String(a.value).toLowerCase() === "true"}
                                  onChange={(e) =>
                                    handleAnsChange(qid, "value", e.target.checked ? "true" : "false")
                                  }
                                  className="h-4 w-4"
                                  disabled={isCompleted}
                                />
                                <span className="text-xs text-[var(--muted)]">Yes / No</span>
                              </label>
                            ) : kind === "number" ? (
                              <input
                                type="number"
                                inputMode="decimal"
                                placeholder="Enter a number"
                                value={a.value ?? ""}
                                onChange={(e) => handleAnsChange(qid, "value", e.target.value)}
                                className="w-full rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10"
                                disabled={isCompleted}
                              />
                            ) : (
                              <textarea
                                rows={2}
                                placeholder="Write a note or free text"
                                value={a.value ?? ""}
                                onChange={(e) => handleAnsChange(qid, "value", e.target.value)}
                                className="w-full rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10"
                                disabled={isCompleted}
                              />
                            )}
                          </td>

                          {/* Note */}
                          <td className="px-3 py-2 w-[260px]">
                            <input
                              type="text"
                              placeholder="Optional note"
                              value={a.note || ""}
                              onChange={(e) => handleAnsChange(qid, "note", e.target.value)}
                              className="w-full rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-black/10"
                              disabled={isCompleted}
                            />
                          </td>

                          {/* Compliant */}
                          <td className="px-3 py-2">
                            <label className="inline-flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={a.isCompliant ?? true}
                                onChange={(e) =>
                                  handleAnsChange(qid, "isCompliant", e.target.checked)
                                }
                                className="h-4 w-4"
                                disabled={isCompleted}
                              />
                              <span className="text-xs text-[var(--muted)]">OK</span>
                            </label>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 flex justify-end">
              {!isCompleted && (
                <button
                  onClick={submitRun}
                  disabled={loading || (run.items ?? []).length === 0}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white shadow-sm bg-[var(--brand-500)] hover:bg-[var(--brand-600)]"
                >
                  <Send className="w-4 h-4" />
                  Submit Run
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
