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
  showCounts = false,
}: {
  capability: ObservabilityCapability;
  heading?: string;
  showCounts?: boolean;
}) {
  const dashboardCount = capability.dashboards?.length ?? 0;
  const ruleCount = capability.rules?.length ?? 0;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="mono-label">{heading}</h3>
        {showCounts && <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">{dashboardCount} dashboards</Badge>
          <Badge variant="neutral">{ruleCount} rule{ruleCount === 1 ? "" : "s"}</Badge>
        </div>}
      </div>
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

export function ObservabilityPin({ label, pin }: { label: string; pin: Pin }) {
  return (
    <div className="min-w-0 rounded bg-[var(--bg-raised)] p-3">
      <span className="mono-label">{label}</span>
      <p className="break-words font-mono text-sm">
        {pin.itemId && `${qualifiedItemId(pin.itemId, pin.sourceId)} · `}v{pin.version}
        {pin.renderContract && ` · render contract ${pin.renderContract}`}
      </p>
      <code className="block break-all text-xs">{pin.digest}</code>
    </div>
  );
}

export function ObservabilityCompatibility({
  capability,
  appVersion,
  packVersion,
  subject = "app",
}: {
  capability: ObservabilityCapability;
  appVersion: string;
  packVersion: string;
  subject?: "app" | "template";
}) {
  const matchVerb = subject === "template" ? "matches" : "satisfies";
  return (
    <p className="break-words font-mono text-sm text-[var(--status-success-fg)]">
      <span className="font-semibold">COMPATIBLE</span> {subject} {appVersion} {matchVerb} {capability.minimumAppVersion}
      <span> · </span>pack {packVersion} {matchVerb} {capability.observabilityPack.versionRange}
    </p>
  );
}
