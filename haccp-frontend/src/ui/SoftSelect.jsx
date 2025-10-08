// src/ui/SoftSelect.jsx
import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export default function SoftSelect({
    value,
    onChange,
    options,            // [{ id, label }]
    className = "",
    menuClassName = "",
}) {
    const [open, setOpen] = useState(false);
    const [dropUp, setDropUp] = useState(false);
    const rootRef = useRef(null);

    useEffect(() => {
        function onDocDown(e) {
            if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
        }

        // Mbyll vetëm kur scroll-i vjen JASHTË komponentit
        function onWinScroll(e) {
            if (!rootRef.current) return;
            if (e?.target && rootRef.current.contains(e.target)) return; // scroll brenda menusë → mos mbyll
            setOpen(false);
        }

        function onResize() { setOpen(false); }
        function onKey(e) { if (e.key === "Escape") setOpen(false); }

        document.addEventListener("mousedown", onDocDown);
        // 'true' = capture, që ta kapim edhe scroll-in e konteinerëve; filtrim me contains mbron menunë
        window.addEventListener("scroll", onWinScroll, true);
        window.addEventListener("resize", onResize);
        window.addEventListener("keydown", onKey);

        return () => {
            document.removeEventListener("mousedown", onDocDown);
            window.removeEventListener("scroll", onWinScroll, true);
            window.removeEventListener("resize", onResize);
            window.removeEventListener("keydown", onKey);
        };
    }, []);

    useEffect(() => {
        if (open && rootRef.current) {
            const btn = rootRef.current.querySelector('button[data-softselect-trigger]');
            const rect = btn?.getBoundingClientRect();
            if (rect) {
                const spaceBelow = window.innerHeight - rect.bottom;
                setDropUp(spaceBelow < 240);
            }
        }
    }, [open]);

    const current =
        options.find((o) => String(o.id) === String(value))?.label ?? options[0]?.label ?? "";

    return (
        <div ref={rootRef} className={`relative ${className}`}>
            <button
                type="button"
                data-softselect-trigger
                onClick={() => setOpen((v) => !v)}
                className="inline-flex w-full items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm
                   ring-1 ring-black/10 shadow-sm hover:bg-black/5 transition-colors"
            >
                <span className="truncate">{current}</span>
                <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div
                    className={`absolute z-40 top-full mt-1 left-0 right-0
                overflow-auto rounded-xl bg-white shadow-lg ring-1 ring-black/10 max-h-[60vh] ${menuClassName}`}
                >
                    {options.map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => { onChange(opt.id); setOpen(false); }}
                            className={`w-full text-left px-3 py-2 text-sm transition-colors ${String(value) === String(opt.id)
                                    ? "bg-[var(--brand-50)] text-[var(--brand-700)]"
                                    : "hover:bg-black/5"
                                }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}

        </div>
    );
}
