import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge, Button, Card, EmptyState, Input } from "7k-design-system/react";

import {
  getOrganizationDORA,
  getPlatformDORA,
  type DORAView,
} from "@/api/adoption";
import { useAsyncResource } from "@/api/hooks";
import { RequireAnalytics } from "@/auth/require-analytics";
import { LoadingState } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { formatUtcTimestamp, isValidDoraMonth, latestCompletedDoraMonth } from "@/lib/time";
import { AdoptionErrorNotice } from "@/pages/adoption/error-notice";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";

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

function DoraPage({ platform }: { platform: boolean }) {
  const { tenant } = useTenant();
  const [params, setParams] = useSearchParams();
  const [defaultMonth] = React.useState(() => latestCompletedDoraMonth(new Date()));
  const rawMonth = params.get("month");
  const month = rawMonth ?? defaultMonth;
  const valid = isValidDoraMonth(month);
  const [draftState, setDraftState] = React.useState({ month, value: month });
  if (draftState.month !== month) setDraftState({ month, value: month });
  const [validationError, setValidationError] = React.useState<{ month: string; message: string } | null>(null);
  const monthError = validationError?.month === month
    ? validationError.message
    : !valid ? "Enter a valid UTC month in YYYY-MM format." : null;
  const { data, loading, error, refetch } = useAsyncResource(
    (authToken) => platform
      ? getPlatformDORA(authToken, month)
      : getOrganizationDORA(authToken, tenant, month),
    [tenant, month, platform],
    { enabled: valid },
  );

  const apply = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidDoraMonth(draftState.value)) {
      setValidationError({ month, message: "Enter a valid UTC month in YYYY-MM format." });
      return;
    }
    setValidationError(null);
    const updated = new URLSearchParams(params);
    updated.set("month", draftState.value);
    setParams(updated);
  };

  const title = platform ? "Instance DORA" : "Organization DORA";
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={platform ? "Instance / Adoption / DORA" : "Govern / Adoption / DORA"}
        title={title}
        lede="The five existing delivery metrics for a reviewed UTC calendar month."
        actions={
          <Link to={platform ? "/platform/adoption" : tenantLink(tenant, "adoption")} className="btn btn-secondary">
            {platform ? "Back to instance adoption" : "Back to organization adoption"}
          </Link>
        }
      />
      <form onSubmit={apply} noValidate className="flex flex-wrap items-end gap-3">
        <Input
          id="dora-month"
          label="UTC month"
          type="month"
          value={draftState.value}
          onChange={(value) => {
            setDraftState({ month, value });
            setValidationError(null);
          }}
          aria-invalid={monthError ? true : undefined}
          aria-describedby={monthError ? "dora-month-error" : undefined}
          required
        />
        <Button type="submit" variant="accent">Apply month</Button>
      </form>
      {monthError && <p id="dora-month-error" role="alert" className="text-sm u-danger">{monthError}</p>}
      {valid && error && <AdoptionErrorNotice error={error} onRetry={refetch} />}
      {valid && data && !loading && !error && <DoraViewContent view={data} />}
      {valid && loading && <LoadingState label="Loading DORA results…" rows={4} />}
      {valid && !data && !loading && !error && (
        <EmptyState title="DORA unavailable" body="No response is available; no zero or healthy result is inferred." />
      )}
      {!valid && !monthError && (
        <EmptyState title="Invalid DORA month" body="Select a real UTC month in YYYY-MM format." />
      )}
    </div>
  );
}

export function OrganizationDoraPage() {
  const { tenant } = useTenant();
  return <RequireAnalytics tenant={tenant}><DoraPage platform={false} /></RequireAnalytics>;
}

export function PlatformDoraPage() {
  const { tenant } = useTenant();
  return <RequireAnalytics tenant={tenant} platform><DoraPage platform /></RequireAnalytics>;
}
