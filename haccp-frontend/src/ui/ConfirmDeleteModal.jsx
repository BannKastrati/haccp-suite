import React, { useEffect } from "react";

export default function ConfirmDeleteModal({
  open,
  itemName = "this item",
  title = "Delete this CCP?",
  confirmText = "Delete",
  cancelText = "Cancel",
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onCancel?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[999]">
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      {/* card */}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-xl bg-white shadow-xl border">
          <div className="px-6 py-5">
            <div className="flex items-start gap-3">
              {/* warning icon */}
              <div className="mt-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-amber-600" fill="currentColor">
                  <path d="M11.001 10h2v5h-2zM11 17h2v2h-2z" />
                  <path d="M12 2 1 21h22L12 2zm0 3.46L20.53 19H3.47L12 5.46z" />
                </svg>
              </div>

              <div className="flex-1">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-gray-600">
                  This will permanently remove <span className="font-medium">“{itemName}”</span>.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-50"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-700 ${
                  loading ? "opacity-70" : ""
                }`}
              >
                {loading ? "Deleting…" : confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
