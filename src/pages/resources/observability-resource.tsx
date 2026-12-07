import * as React from "react";
import { Alert, Button, Card, Spinner } from "7k-design-system/react";
import { getInstanceObservability, preflightDeploymentPlan, submitDeploymentPlan, type DeploymentPreflight } from "@/api/deployment-plans";
import { useAsyncResource } from "@/api/hooks";
import { useTenant } from "@/tenant/tenant-context";
import { useAuth } from "@/auth/auth-context";
import { ObservabilityPlanSection } from "@/components/observability/plan-section";
import { CompanionCard } from "@/components/observability/companion-card";
import type { components } from "@/api/__generated__/schema";

type ObservabilityInput = components["schemas"]["ObservabilityInput"];

export function ObservabilityResource({ instanceId }: { instanceId: string }) {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const [idempotencyKey] = React.useState(() => crypto.randomUUID());
  const status = useAsyncResource((token) => getInstanceObservability(token, tenant, instanceId), [tenant, instanceId], { refetchIntervalMs: 5_000 });
  const [preflight, setPreflight] = React.useState<DeploymentPreflight | null>(null);
  const [observability, setObservability] = React.useState<ObservabilityInput>({ mode: "provision" });
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const editorActive = preflight !== null && !status.data?.companion;

  const provision = async () => {
    setError(null);
    try {
      const result = await preflightDeploymentPlan(token, tenant, {
        operation: "provisionExisting", instanceId,
        deployment: { targetId: "", targetRevision: 0, spec: {} }, observability: { mode: "provision" }, idempotencyKey,
      });
      setPreflight(result);
      setObservability(result.plan.observability);
    } catch (err) { setError(err instanceof Error ? err.message : "Observability preflight unavailable"); }
  };
  const submit = async () => {
    if (!preflight || status.data?.companion) return;
    setSubmitting(true);
    setError(null);
    try {
      const reviewed = await preflightDeploymentPlan(token, tenant, {
        operation: "provisionExisting", instanceId, source: preflight.plan.source, deployment: preflight.plan.deployment,
        observability, idempotencyKey,
      });
      await submitDeploymentPlan(token, tenant, {
        operation: "provisionExisting", instanceId, source: reviewed.plan.source, deployment: reviewed.plan.deployment,
        observability: reviewed.plan.observability, planFingerprint: reviewed.plan.planFingerprint, idempotencyKey,
      });
      setPreflight(null);
      status.refetch();
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to provision observability"); }
    finally { setSubmitting(false); }
  };

  return <Card><div className="card-header"><h2 className="mono-label">Observability</h2><p className="card-lede">Target-side verification gates Grafana links; application health alone is insufficient.</p></div><div className="card-body space-y-4">
    {status.loading && !status.data && <div className="flex items-center gap-2" aria-busy="true"><Spinner size="sm" aria-hidden /><span>Checking exact app metadata…</span></div>}
    {status.error && <Alert variant="danger"><div className="observability-actions flex flex-wrap items-center gap-3"><span>{status.error.message}</span><Button variant="secondary" size="sm" onClick={status.refetch}>Retry</Button></div></Alert>}
    {status.data && <CompanionCard status={status.data} onProvision={editorActive ? undefined : provision} onRecheck={editorActive ? undefined : status.refetch} />}
    {editorActive && <><ObservabilityPlanSection preflight={preflight} value={observability} onChange={setObservability} /><div className="observability-actions flex justify-end gap-2"><Button variant="ghost" onClick={() => setPreflight(null)}>Cancel</Button><Button variant="glow-accent" onClick={submit} disabled={submitting}>{submitting ? "Submitting…" : "Deploy with observability"}</Button></div></>}
    {error && <Alert variant="danger">{error}</Alert>}
  </div></Card>;
}
