import React, { useState } from "react";
import { FaFilePdf, FaFileExcel } from "react-icons/fa";
import { download } from "../services/downloads.js";

function getDevUserId() {
  const env = import.meta?.env?.VITE_DEV_USER_ID;
  if (env) return Number(env);
  try {
    const me = JSON.parse(localStorage.getItem("me") || "{}");
    return Number(me?.id ?? me?.userId ?? me?.appUserId ?? 3);
  } catch {
    return 3;
  }
}

/**
 * ExportButtons – shfaq ikona PDF/XLSX që shkarkojnë dokumentet.
 *
 * Props:
 *  - basePath: p.sh. "/api/exports/hazards" (pa .pdf/.xlsx)
 *  - filenameBase: p.sh. "Hazards"
 *  - query: { ...filtrat aktualë }  (p.sh. { search, status, FromUtc, ToUtc })
 *  - className: stil shtesë
 *  - labels: { pdf?: string, xlsx?: string }  // për i18n; default anglisht
 */
export default function ExportButtons({
  basePath,
  filenameBase,
  query = {},
  className = "",
  labels = { pdf: "Download PDF", xlsx: "Download Excel" },
}) {
  const [busy, setBusy] = useState(false);

  async function go(ext) {
    const dev = !!import.meta?.env?.DEV;
    const devUserId = getDevUserId();
    setBusy(true);
    try {
      await download(`${basePath}.${ext}`, {
        query: dev ? { ...query, devUserId } : query,
        headers: dev ? { "X-Dev-UserId": String(devUserId) } : {},
        filename: `${filenameBase}-${new Date().toISOString().slice(0, 10)}.${ext}`,
      });
    } finally {
      setBusy(false);
    }
  }

  const btn =
    "p-2 rounded-xl border border-transparent hover:bg-black/5 hover:border-black/10 " +
    "disabled:opacity-50 transition-colors";

  return (
    <div className={`flex items-center gap-2 ${className}`} aria-label="Exports">
      {/* PDF */}
      <button
        type="button"
        title={labels.pdf}
        aria-label={labels.pdf}
        className={btn}
        disabled={busy}
        onClick={() => go("pdf")}
      >
        <FaFilePdf size={18} color="#E53935" />
      </button>

      {/* Excel */}
      <button
        type="button"
        title={labels.xlsx}
        aria-label={labels.xlsx}
        className={btn}
        disabled={busy}
        onClick={() => go("xlsx")}
      >
        <FaFileExcel size={18} color="#2E7D32" />
      </button>
    </div>
  );
}
