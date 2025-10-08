import React from "react";
import Button from "./Button.jsx";

export default function FormActions({
  onCancel,
  saving = false,
  saveDisabled = false,
  cancelText = "Cancel",
  saveText = "Save",
  className = "",
}) {
  return (
    <div className={`flex items-center justify-end gap-3 ${className}`}>
      <Button type="button" variant="secondary" onClick={onCancel}>
        {cancelText}
      </Button>
      <Button type="submit" variant="primary" disabled={saving || saveDisabled}>
        {saving ? "Saving…" : saveText}
      </Button>
    </div>
  );
}
