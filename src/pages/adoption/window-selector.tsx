import { FormGroup, Select } from "7k-design-system/react";

import type { AdoptionWindow } from "@/api/adoption";

export function WindowSelector({
  value,
  onChange,
}: {
  value: AdoptionWindow;
  onChange: (value: AdoptionWindow) => void;
}) {
  return (
    <FormGroup label="Rolling UTC window" labelFor="adoption-window" className="min-w-0">
      <Select
        id="adoption-window"
        value={value}
        onChange={(event) => onChange(event.target.value as AdoptionWindow)}
      >
        <option value="24h">Last 24 hours (UTC)</option>
        <option value="7d">Last 7 days (UTC)</option>
        <option value="30d">Last 30 days (UTC)</option>
      </Select>
    </FormGroup>
  );
}
