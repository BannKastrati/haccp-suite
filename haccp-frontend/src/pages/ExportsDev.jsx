// src/pages/ExportsDev.jsx
import React, { useState } from "react";
import { download } from "../services/downloads.js";

const DEFAULT_DEV_USER_ID = Number(import.meta?.env?.VITE_DEV_USER_ID ?? 3); // 3 = Operator

export default function ExportsDev() {
  const [devUserId, setDevUserId] = useState(DEFAULT_DEV_USER_ID);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function doDownload(path, filenamePrefix) {
    setBusy(true);
    setMessage(null);
    try {
      // i kalojmë si query dhe si header për kompatibilitet me [DevImpersonate]
      await download(path, {
        query: { devUserId },
        headers: { "X-Dev-UserId": String(devUserId) },
        filename: `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      });
      setMessage("Downloaded ✅");
    } catch (err) {
      setMessage(err?.message || "Download failed");
    } finally {
      setBusy(false);
    }
  }

  function downloadHazards()   { return doDownload("/api/exports/hazards.xlsx",   "hazards"); }
  function downloadSuppliers() { return doDownload("/api/exports/suppliers.xlsx", "suppliers"); }
  // shembullë shtesë nëse ke export për runs:
  // function downloadRunsExcel() { return doDownload("/api/exports/checklist-runs/excel", "checks"); }
  // function downloadRunsPdf()   { return download("/api/exports/checklist-runs/pdf", { query:{devUserId}, headers:{ "X-Dev-UserId": String(devUserId) }, filename:`checks-${Date.now()}.pdf` }); }

  return (
    <div style={{ maxWidth: 560, margin: "2rem auto", fontFamily: "system-ui" }}>
      <h2>Exports (Dev)</h2>

      <label style={{ display: "block", marginBottom: 12 }}>
        devUserId:&nbsp;
        <input
          type="number"
          value={devUserId}
          onChange={(e) => setDevUserId(Number(e.target.value || 0))}
          style={{ width: 120 }}
        />
        <span style={{ marginLeft: 8, color: "#666" }}>
          (p.sh. 3 = Operator, 5 = Verifier, 7 = CompanyAdmin)
        </span>
      </label>

      <div style={{ display: "flex", gap: 12, marginBottom: 8 }}>
        <button onClick={downloadHazards} disabled={busy} style={{ padding: "8px 14px" }}>
          {busy ? "Downloading…" : "Download Hazards.xlsx"}
        </button>
        <button onClick={downloadSuppliers} disabled={busy} style={{ padding: "8px 14px" }}>
          {busy ? "Downloading…" : "Download Suppliers.xlsx"}
        </button>
      </div>

      {message && <p style={{ marginTop: 12 }}>{message}</p>}

      <p style={{ marginTop: 16, color: "#666" }}>
        Ky ekran përdor <code>devUserId</code> vetëm për zhvillim. Në prodhim do përdoret JWT (automatike nga <code>apiFetch</code>).
      </p>
    </div>
  );
}
