// src/ui/Button.jsx
import React from "react";

const base =
  "inline-flex items-center justify-center gap-2 rounded-2xl text-sm font-semibold focus:outline-none focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed";

const variants = {
  // do ta ngjyrosim me CSS var më poshtë
  primary: "text-white bg-[var(--btn)] hover:brightness-110 focus:ring-[var(--btn)]",
  secondary:
    "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-indigo-500",
  successSoft:
    "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 focus:ring-emerald-400",
  dangerSoft:
    "bg-rose-100 text-rose-700 hover:bg-rose-200 focus:ring-rose-400",
};

const sizes = { sm: "h-9 px-4", md: "h-10 px-5", lg: "h-11 px-6" };

export default function Button({
  as: Tag = "button",
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  // KËTU vendosim ngjyrën #247ba0 për primary
  const style = variant === "primary" ? { "--btn": "#247ba0" } : undefined;

  return (
    <Tag
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      style={style}
      {...props}
    >
      {children}
    </Tag>
  );
}
