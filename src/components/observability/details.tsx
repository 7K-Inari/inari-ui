import { Badge } from "7k-design-system/react";
import type { components } from "@/api/__generated__/schema";
import { qualifiedItemId } from "./utils";

type ObservabilityCapability = components["schemas"]["ObservabilityCapability"];

type Pin = {
  itemId?: string;
  sourceId?: string;
  version: string;
  digest: string;
  renderContract?: string;
};

export function ObservabilityAssets({
  capability,
  heading = "Included in this exact version",
}: {
  capability: ObservabilityCapability;
  heading?: string;
}) {
  return (
    <div>
      <h3 className="font-medium">{heading}</h3>
      <ul className="mt-2 space-y-2">
        {capability.dashboards?.map((dashboard) => (
          <li key={dashboard.uid} className="flex flex-wrap justify-between gap-2">
            <span>{dashboard.title}</span>
            <code className="break-all">{dashboard.uid}</code>
          </li>
        ))}
        {capability.rules?.map((rule) => (
          <li key={`${rule.file}-${rule.evaluation}`} className="flex flex-wrap justify-between gap-2">
            <code className="break-all">{rule.file}</code>
            <Badge variant="neutral">{rule.evaluation}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ObservabilityPin({
  label,
  pin,
  compatibility,
}: {
  label: string;
  pin: Pin;
  compatibility?: string;
}) {
  return (
    <div className="min-w-0 rounded bg-[var(--bg-raised)] p-3">
      <span className="text-xs text-[var(--text-secondary)]">{label}</span>
      <p className="break-words">{qualifiedItemId(pin.itemId, pin.sourceId)} · v{pin.version}</p>
      <code className="block break-all text-xs">{pin.digest}</code>
      {compatibility && <span className="block text-xs">{compatibility}</span>}
      {pin.renderContract && <code className="block break-all text-xs">{pin.renderContract}</code>}
    </div>
  );
}
