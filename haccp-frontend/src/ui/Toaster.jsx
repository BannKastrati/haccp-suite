import React, {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";

const ToastCtx = createContext(null);

// module-level handle used by the named export `toast(...)`
let globalPush = null;

export function ToasterProvider({ children }) {
  const idRef = useRef(1);
  const [toasts, setToasts] = useState([]);

  const api = useMemo(
    () => ({
      push(toast) {
        const id = idRef.current++;
        const t = { id, duration: 3000, variant: "success", ...toast };
        setToasts((prev) => [...prev, t]);
        setTimeout(
          () => setToasts((prev) => prev.filter((x) => x.id !== id)),
          t.duration
        );
      },
      remove(id) {
        setToasts((prev) => prev.filter((x) => x.id !== id));
      },
    }),
    []
  );

  // expose the push function globally so code can `import { toast }`
  useEffect(() => {
    globalPush = api.push;
    return () => {
      if (globalPush === api.push) globalPush = null;
    };
  }, [api]);

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={[
              "pointer-events-auto w-80 rounded-lg border px-4 py-3 shadow-lg",
              t.variant === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : t.variant === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                {t.title && <div className="font-semibold">{t.title}</div>}
                {t.description && (
                  <div className="text-sm opacity-90">{t.description}</div>
                )}
              </div>
              <button
                className="ml-2 text-sm opacity-70 hover:opacity-100"
                onClick={() => api.remove(t.id)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToasterProvider");
  return ctx;
}

/**
 * Named export for convenience:
 *   import { toast } from "./ui/Toaster";
 *   toast("Saved!", "success");
 *   toast({ title: "Oops", description: "Try again", variant: "error", duration: 3500 });
 */
export function toast(input, variantOrOpts) {
  let t = {};
  if (typeof input === "string") {
    t.title =
      input; /* optional second arg: "success" | "error" | "warning" or object */
    if (typeof variantOrOpts === "string") t.variant = variantOrOpts;
    else if (variantOrOpts && typeof variantOrOpts === "object")
      Object.assign(t, variantOrOpts);
  } else if (input && typeof input === "object") {
    t = input;
  }

  if (typeof globalPush === "function") {
    globalPush(t);
  } else {
    // fallback if provider hasn't mounted yet
    window.alert(t.title || t.description || "");
  }
}
