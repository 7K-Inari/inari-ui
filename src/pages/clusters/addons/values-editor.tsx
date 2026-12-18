import * as React from "react";

import { validateValuesText } from "@/pages/clusters/addons/values-editor-validation";

export interface ValuesEditorProps {
  id: string;
  value: string;
  schema: Record<string, unknown> | null;
  disabled?: boolean;
  onChange: (text: string) => void;
}

// Presentational YAML editor with inline parse/schema errors. Parents compute
// validity themselves via validateValuesText(value, schema).
export function ValuesEditor({ id, value, schema, disabled, onChange }: ValuesEditorProps) {
  const { errors } = React.useMemo(() => validateValuesText(value, schema), [value, schema]);

  return (
    <div className="space-y-1.5">
      <textarea
        id={id}
        className="input font-mono w-full"
        rows={10}
        spellCheck={false}
        value={value}
        disabled={disabled}
        aria-invalid={errors.length > 0}
        aria-describedby={errors.length > 0 ? `${id}-errors` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {errors.length > 0 && (
        <ul id={`${id}-errors`} className="text-sm u-danger space-y-0.5">
          {errors.map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      )}
      {schema && Object.keys(schema).length > 0 && errors.length === 0 && (
        <p className="text-xs u-muted">Validated against the version&apos;s values schema.</p>
      )}
    </div>
  );
}
