import { Badge, Card } from "7k-design-system/react";

import type { DORAView } from "@/api/adoption";
import { formatUtcTimestamp } from "@/lib/time";

const DORA_METRICS = [
  {
    key: "changeLeadTimeHours",
    title: "Change lead time",
    definition: "Time from a change’s commit on main to its stable production deployment.",
    unit: "hours",
  },
  {
    key: "deploymentsPerWeek",
    title: "Deployment frequency",
    definition: "Number of stable production deployments per week.",
    unit: "deployments/week",
  },
  {
    key: "failedDeploymentRecoveryHours",
    title: "Failed deployment recovery time",
    definition: "Time from a failed stable deployment requiring immediate intervention to restored service.",
    unit: "hours",
  },
  {
    key: "changeFailRate",
    title: "Change fail rate",
    definition: "Stable deployments requiring immediate intervention divided by all stable deployments.",
    unit: "rate",
  },
  {
    key: "deploymentReworkRate",
    title: "Deployment rework rate",
    definition: "Unplanned deployments caused by a production incident divided by all stable deployments.",
    unit: "rate",
  },
] as const;

function DoraValue({ view, metricKey, unit }: { view: DORAView; metricKey: typeof DORA_METRICS[number]["key"]; unit: string }) {
  const value = view[metricKey];
  if (view.status === "unknown" || value === null) {
    const reason = view.reason ?? "unknown";
    return (
      <div className="space-y-2">
        <span aria-label="No reviewed value" className="mono-data text-xl">—</span>
        <div><Badge variant="neutral">Unknown — no reviewed result</Badge></div>
        <p className="mono-caption">{reason}</p>
      </div>
    );
  }
  return (
    <p className="mono-data text-xl">
      {new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(value)}
      <span className="text-xs u-muted"> {unit}</span>
    </p>
  );
}

export function DoraViewContent({ view }: { view: DORAView }) {
  return (
    <div className="space-y-4">
      <Card>
        <div className="card-body">
          <dl className="grid gap-3 md:grid-cols-3">
            <div><dt className="mono-label">UTC month</dt><dd>{view.month}</dd></div>
            <div>
              <dt className="mono-label">Start (inclusive)</dt>
              <dd><time dateTime={view.start}>{formatUtcTimestamp(view.start)}</time></dd>
            </div>
            <div>
              <dt className="mono-label">End (exclusive)</dt>
              <dd><time dateTime={view.end}>{formatUtcTimestamp(view.end)}</time></dd>
            </div>
          </dl>
          <p className="mt-4 text-sm u-muted">
            Reviewed monthly results only. Missing review evidence is unknown, never zero; no estimation,
            organization-attribution heuristic, real-time recomputation, or production-readiness rating is applied.
          </p>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DORA_METRICS.map((metric) => (
          <Card key={metric.key}>
            <div className="card-header"><h2 className="mono-label">{metric.title}</h2></div>
            <div className="card-body space-y-3">
              <p className="text-sm u-muted">{metric.definition}</p>
              <DoraValue view={view} metricKey={metric.key} unit={metric.unit} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
