import React from "react";

export default function SimpleFormFromSchema({ schema, values, onChange }) {
  const fields = Array.isArray(schema?.fields) ? schema.fields : [];

  const set = (k, v) => onChange({ ...values, [k]: v });

  return (
    <div className="space-y-4">
      {fields.length === 0 && <p className="text-sm text-gray-500">No fields defined.</p>}
      {fields.map((f) => {
        const key = f.key;
        const type = (f.type || "text").toLowerCase();
        const label = f.label || key;
        if (type === "number")
          return (
            <div key={key} className="space-y-1">
              <label className="block text-sm font-medium">{label}</label>
              <input
                type="number"
                step="any"
                value={values[key] ?? ""}
                onChange={(e) => set(key, e.target.value === "" ? "" : Number(e.target.value))}
                className="w-full rounded border border-gray-300 px-3 py-2"
              />
            </div>
          );
        if (type === "checkbox")
          return (
            <label key={key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(values[key])}
                onChange={(e) => set(key, e.target.checked)}
                className="h-4 w-4"
              />
              <span>{label}</span>
            </label>
          );
        return (
          <div key={key} className="space-y-1">
            <label className="block text-sm font-medium">{label}</label>
            <input
              type="text"
              value={values[key] ?? ""}
              onChange={(e) => set(key, e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
        );
      })}
      {/* Always include an optional notes box */}
      <div className="space-y-1">
        <label className="block text-sm font-medium">Notes</label>
        <textarea
          value={values.__notes ?? ""}
          onChange={(e) => set("__notes", e.target.value)}
          className="w-full rounded border border-gray-300 px-3 py-2"
          rows={3}
        />
      </div>
    </div>
  );
}
