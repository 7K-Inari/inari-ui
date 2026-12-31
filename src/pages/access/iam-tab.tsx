import * as React from "react";
import { Link } from "react-router-dom";
import { parse } from "yaml";
import { Badge, Button, Card, Input, Textarea } from "7k-design-system/react";

import { ApiError } from "@/api/client";
import { useAsyncResource } from "@/api/hooks";
import {
  applyIAM,
  getEffectiveAccess,
  getIAMReconciliation,
  listIAMPolicies,
  listIAMResourcePolicies,
  listIAMRoleBindings,
  listIAMRoles,
  planIAM,
  simulateIAM,
  type IAMEffectivePage,
  type IAMPlan,
  type IAMPlanRequest,
  type IAMProjectionStatus,
} from "@/api/iam";
import { useAuth } from "@/auth/auth-context";
import { LoadingState } from "@/components/loading";
import { CapabilityGate, useOrgCapabilities } from "@/pages/settings/components/capability-gate";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";

const DEFAULT_BUNDLE = `bundle:
  policies: []
  roles: []
  roleBindings: []
  resourcePolicies: []
`;

interface Overview {
  policies: Awaited<ReturnType<typeof listIAMPolicies>>;
  roles: Awaited<ReturnType<typeof listIAMRoles>>;
  bindings: Awaited<ReturnType<typeof listIAMRoleBindings>>;
  resources: Awaited<ReturnType<typeof listIAMResourcePolicies>>;
  reconciliation: IAMProjectionStatus;
}

interface DocumentRow {
  id: string;
  name: string;
  version: number;
  detail: string;
}

function DocumentList({ title, rows, cursor }: { title: string; rows: DocumentRow[]; cursor?: string }) {
  return (
    <section className="space-y-2">
      <h3 className="mono-label">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm u-muted">No documents in this bounded page.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border" role="region" aria-label={title} tabIndex={0}>
          <table className="w-full text-sm">
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t first:border-t-0">
                  <td className="px-4 py-2 font-medium">{row.name}</td>
                  <td className="px-4 py-2 u-muted">v{row.version}</td>
                  <td className="px-4 py-2 u-muted">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cursor && <p className="text-xs u-muted">Next cursor: {cursor}</p>}
    </section>
  );
}

function actionError(error: unknown, fallback: string): string {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

export function IAMTab() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { canManageRbac } = useOrgCapabilities();
  const { data: overview, loading, error, refetch } = useAsyncResource<Overview>(async (t) => {
    const [policies, roles, bindings, resources, reconciliation] = await Promise.all([
      listIAMPolicies(t, tenant, { limit: 50 }),
      listIAMRoles(t, tenant, { limit: 50 }),
      listIAMRoleBindings(t, tenant, { limit: 50 }),
      listIAMResourcePolicies(t, tenant, { limit: 50 }),
      getIAMReconciliation(t, tenant),
    ]);
    return { policies, roles, bindings, resources, reconciliation };
  }, [tenant]);

  const [bundleText, setBundleText] = React.useState(DEFAULT_BUNDLE);
  const [expectedRevision, setExpectedRevision] = React.useState("");
  const [idempotencyKey, setIdempotencyKey] = React.useState<string>(() => crypto.randomUUID());
  const [plan, setPlan] = React.useState<IAMPlan | null>(null);
  const [applyOutcome, setApplyOutcome] = React.useState<Awaited<ReturnType<typeof applyIAM>> | null>(null);
  const [planning, setPlanning] = React.useState(false);
  const [applying, setApplying] = React.useState(false);
  const [planError, setPlanError] = React.useState<string | null>(null);

  const [subjectUserId, setSubjectUserId] = React.useState("");
  const [action, setAction] = React.useState("");
  const [resourceIrn, setResourceIrn] = React.useState("");
  const [clusterId, setClusterId] = React.useState("");
  const [after, setAfter] = React.useState("");
  const [limit, setLimit] = React.useState("50");
  const [effective, setEffective] = React.useState<IAMEffectivePage | null>(null);
  const [explanation, setExplanation] = React.useState<Awaited<ReturnType<typeof simulateIAM>> | null>(null);
  const [useProposed, setUseProposed] = React.useState(false);
  const [inspecting, setInspecting] = React.useState(false);
  const [simulating, setSimulating] = React.useState(false);
  const [inspectError, setInspectError] = React.useState<string | null>(null);

  const reviewPlan = async () => {
    setPlanning(true);
    setPlanError(null);
    setApplyOutcome(null);
    try {
      const request = parse(bundleText) as IAMPlanRequest;
      if (!request || typeof request !== "object" || !request.bundle || typeof request.bundle !== "object") {
        throw new Error("bundle must be a YAML or JSON object");
      }
      if (expectedRevision.trim()) {
        const revision = Number(expectedRevision);
        if (!Number.isSafeInteger(revision) || revision < 0) {
          throw new Error("expected revision must be a non-negative integer");
        }
        request.expectedRevision = revision;
      }
      const reviewed = await planIAM(token, tenant, request);
      setPlan(reviewed);
      setIdempotencyKey(crypto.randomUUID());
      setUseProposed(false);
    } catch (err) {
      setPlan(null);
      setPlanError(actionError(err, "Failed to review plan"));
    } finally {
      setPlanning(false);
    }
  };

  const applyReviewedPlan = async () => {
    if (!plan) return;
    setApplying(true);
    setPlanError(null);
    try {
      const outcome = await applyIAM(token, tenant, plan, idempotencyKey);
      setApplyOutcome(outcome);
      refetch();
    } catch (err) {
      setPlanError(actionError(err, "Failed to apply plan"));
    } finally {
      setApplying(false);
    }
  };

  const filters = () => ({
    subjectUserId: subjectUserId || undefined,
    action: action || undefined,
    resourceIrn: resourceIrn || undefined,
    clusterId: clusterId || undefined,
    after: after || undefined,
    limit: limit.trim() ? Number(limit) : 50,
  });

  const inspectAccess = async () => {
    setInspecting(true);
    setInspectError(null);
    try {
      setEffective(await getEffectiveAccess(token, tenant, filters()));
    } catch (err) {
      setInspectError(actionError(err, "Failed to inspect effective access"));
    } finally {
      setInspecting(false);
    }
  };

  const simulateAccess = async () => {
    setSimulating(true);
    setInspectError(null);
    try {
      const selected = filters();
      setExplanation(await simulateIAM(token, tenant, {
        orgId: "",
        action: selected.action ?? "",
        resourceIrn: selected.resourceIrn ?? "",
        subjectUserId: selected.subjectUserId,
        clusterId: selected.clusterId,
        proposed: useProposed && plan ? plan : undefined,
      }));
    } catch (err) {
      setInspectError(actionError(err, "Failed to simulate access"));
    } finally {
      setSimulating(false);
    }
  };

  if (error) {
    return <Card><div className="card-body">Failed to load IAM state: {error.message}</div></Card>;
  }
  if (loading && !overview) {
    return <LoadingState label="Loading IAM state…" />;
  }

  const policyRows: DocumentRow[] = (overview?.policies.policies ?? []).map((stored) => ({
    id: stored.id,
    name: stored.policy.name,
    version: stored.activeVersion,
    detail: stored.origin,
  }));
  const roleRows: DocumentRow[] = (overview?.roles.roles ?? []).map((stored) => ({
    id: stored.id,
    name: stored.role.name,
    version: stored.activeVersion,
    detail: `${stored.role.policyRefs?.length ?? 0} policy refs`,
  }));
  const bindingRows: DocumentRow[] = (overview?.bindings.roleBindings ?? []).map((stored) => ({
    id: stored.id,
    name: stored.binding.name,
    version: stored.activeVersion,
    detail: `${stored.binding.roleRef} · ${stored.active ? "active" : "inactive"}`,
  }));
  const resourceRows: DocumentRow[] = (overview?.resources.resourcePolicies ?? []).map((stored) => ({
    id: stored.id,
    name: stored.policy.name,
    version: stored.activeVersion,
    detail: stored.ownership,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm u-muted">
          Organization-owned identity and publication documents. OpenFGA remains the decision engine; this console never evaluates access locally.
        </p>
        {!canManageRbac && <Badge variant="neutral">Read-only</Badge>}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <DocumentList title="Identity Policies" rows={policyRows} cursor={overview?.policies.nextCursor} />
        <DocumentList title="Roles" rows={roleRows} cursor={overview?.roles.nextCursor} />
        <DocumentList title="RoleBindings" rows={bindingRows} cursor={overview?.bindings.nextCursor} />
        <DocumentList title="ResourcePolicies" rows={resourceRows} cursor={overview?.resources.nextCursor} />
      </div>

      <Card>
        <div className="card-header"><h2 className="mono-label">Plan and apply</h2></div>
        <div className="card-body space-y-4">
          <div>
            <label className="form-label" htmlFor="iam-bundle">Bundle YAML or JSON</label>
            <Textarea id="iam-bundle" value={bundleText} onChange={(event) => setBundleText(event.target.value)} rows={8} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="form-label" htmlFor="iam-expected-revision">Expected revision (optional)</label>
              <Input id="iam-expected-revision" value={expectedRevision} onChange={(value) => setExpectedRevision(value)} placeholder="Current policy-set revision" />
            </div>
            <div>
              <label className="form-label" htmlFor="iam-idempotency">Idempotency-Key</label>
              <Input id="iam-idempotency" value={idempotencyKey} onChange={(value) => setIdempotencyKey(value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <CapabilityGate capability="manageRbac" mode="disable">
              <Button onClick={reviewPlan} disabled={planning || !canManageRbac}>{planning ? "Reviewing…" : "Review plan"}</Button>
            </CapabilityGate>
            <CapabilityGate capability="manageRbac" mode="disable">
              <Button variant="secondary" onClick={applyReviewedPlan} disabled={!plan || applying || !plan.guardrail.allowed || !canManageRbac}>
                {applying ? "Applying…" : "Apply plan"}
              </Button>
            </CapabilityGate>
          </div>
          {planError && <p className="text-sm u-danger">{planError}</p>}
          {plan && (
            <div className="space-y-1 text-sm">
              <p>Plan hash: <code>{plan.planHash}</code></p>
              <p>Document changes: {plan.documentChanges?.length ?? 0} · Approval required: {String(plan.approvalRequired)}</p>
              <p>Last-effective-admin guardrail: {plan.guardrail.allowed ? "retained" : "rejected"}</p>
            </div>
          )}
          {applyOutcome && (
            <div className="space-y-1 text-sm">
              <p>Revision {applyOutcome.revision} · <Badge variant="neutral">{applyOutcome.projectionState}</Badge></p>
              {applyOutcome.approvalId && (
                <p>
                  Approval request <code>{applyOutcome.approvalId}</code> is waiting for an independent approver in the{" "}
                  <Link to={tenantLink(tenant, "approvals")} className="underline underline-offset-2">approvals inbox</Link>.
                </p>
              )}
            </div>
          )}
        </div>
      </Card>

      <Card>
        <div className="card-header"><h2 className="mono-label">Effective access and simulation</h2></div>
        <div className="card-body space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="form-label" htmlFor="iam-subject">Subject user ID (optional)</label><Input id="iam-subject" value={subjectUserId} onChange={setSubjectUserId} placeholder="Caller" /></div>
            <div><label className="form-label" htmlFor="iam-action">Action</label><Input id="iam-action" value={action} onChange={setAction} placeholder="catalog.items.read" /></div>
            <div><label className="form-label" htmlFor="iam-resource">Exact resource IRN</label><Input id="iam-resource" value={resourceIrn} onChange={setResourceIrn} placeholder="irn:inari:tenancy:…" /></div>
            <div><label className="form-label" htmlFor="iam-cluster">Exact cluster ID (optional)</label><Input id="iam-cluster" value={clusterId} onChange={setClusterId} /></div>
            <div><label className="form-label" htmlFor="iam-after">After cursor (optional)</label><Input id="iam-after" value={after} onChange={setAfter} /></div>
            <div><label className="form-label" htmlFor="iam-limit">Bounded page limit (1–200)</label><Input id="iam-limit" value={limit} onChange={setLimit} inputMode="numeric" /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={inspectAccess} disabled={inspecting}>{inspecting ? "Inspecting…" : "Inspect access"}</Button>
            <Button variant="secondary" onClick={simulateAccess} disabled={simulating || !action || !resourceIrn}>{simulating ? "Simulating…" : "Simulate access"}</Button>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="checkbox" checked={useProposed} disabled={!plan} onChange={(event) => setUseProposed(event.target.checked)} />
              Use reviewed plan in simulation
            </label>
          </div>
          {inspectError && <p className="text-sm u-danger">{inspectError}</p>}
          {effective && (
            <div className="space-y-2">
              {(effective.entries ?? []).map((entry, index) => (
                <div key={`${entry.subjectUserId}-${entry.action}-${index}`} className="rounded-md border px-3 py-2 text-sm">
                  <div className="font-medium">{entry.action}</div>
                  <div className="u-muted">{entry.resourceIrn}</div>
                  <div>Allowed: {String(entry.explanation.allowed)} · Reason: {entry.explanation.reason}</div>
                </div>
              ))}
              {(effective.entries ?? []).length === 0 && <p className="text-sm u-muted">No effective access entries.</p>}
              {effective.nextCursor && <p className="text-xs u-muted">Next cursor: {effective.nextCursor}</p>}
            </div>
          )}
          {explanation && (
            <p className="text-sm">Simulation allowed: {String(explanation.allowed)} · Reason: {explanation.reason}</p>
          )}
        </div>
      </Card>

      {overview?.reconciliation && (
        <Card>
          <div className="card-header"><h2 className="mono-label">Reconciliation</h2></div>
          <div className="card-body text-sm">
            <p>State: <Badge variant="neutral">{overview.reconciliation.state}</Badge></p>
            <p>Desired revision: {overview.reconciliation.desiredPolicyRevision} · Applied revision: {overview.reconciliation.appliedPolicyRevision}</p>
            <p>Retry count: {overview.reconciliation.retryCount}</p>
          </div>
        </Card>
      )}
    </div>
  );
}
