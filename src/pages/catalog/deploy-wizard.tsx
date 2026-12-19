import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, ChevronLeft } from "lucide-react";

import { getCatalogItem } from "@/api/catalog";
import { itemRouteID } from "@/api/identity";
import { ApiError } from "@/api/client";
import { getDeploy } from "@/api/deploys";
import type { Deploy } from "@/api/types";
import {
  getDeploymentPlan,
  preflightDeploymentPlan,
  submitDeploymentPlan,
  type DeploymentPlan,
  type DeploymentPlanRequest,
  type DeploymentPreflight,
} from "@/api/deployment-plans";
import { listGitRepos } from "@/api/git-repos";
import { useAsyncResource } from "@/api/hooks";
import { listTeams } from "@/api/tenants";
import { useAuth } from "@/auth/auth-context";
import { Alert, Badge, Button, Card, Input, Spinner } from "7k-design-system/react";

import { PageHeader } from "@/components/page-header";
import { SourceBadge } from "@/components/catalog/source-badge";
import { Stepper } from "@/components/stepper";
import { PolicyDenialNotice } from "@/components/policy-denial";
import { ActionErrorNotice } from "@/components/limit-exceeded";
import { CompanionCard } from "@/components/observability/companion-card";
import { ObservabilityPlanSection } from "@/components/observability/plan-section";
import { ObservabilityReviewSection } from "@/components/observability/review-section";
import { SchemaForm, type SchemaFormHandle } from "@/components/schema-form/schema-form";
import { applyHintsToSchema, hintsToUiSchema } from "@/components/schema-form/ui-hints";
import { RepoPicker } from "@/pages/settings/org/git/repo-picker";
import { useTenant } from "@/tenant/tenant-context";
import { tenantLink } from "@/tenant/tenant-link";
import type { components } from "@/api/__generated__/schema";

const NAME_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const STEPS = ["Configure", "Review", "Status"] as const;
const EMPTY_OBJECT = {};
type ObservabilityInput = components["schemas"]["ObservabilityInput"];

function PlanStatus({ planId }: { planId: string }) {
  const { tenant } = useTenant();
  const { data: plan } = useAsyncResource((token) => getDeploymentPlan(token, tenant, planId), [planId, tenant], { refetchIntervalMs: 1_500 });
  const appInstanceId = plan?.appInstanceId;
  const { data: appDeploy } = useAsyncResource((token) => getDeploy(token, appInstanceId!, tenant), [appInstanceId, tenant], { enabled: !!appInstanceId, refetchIntervalMs: 1_500 });
  if (!plan) return <div className="wizard-status-pending" aria-busy="true"><Spinner size="sm" aria-hidden /> Checking plan status…</div>;
  return <PlanStatusView plan={plan} appDeploy={appDeploy} />;
}

function PlanStatusView({ plan, appDeploy }: { plan: DeploymentPlan; appDeploy?: Deploy | null }) {
  const { tenant } = useTenant();
  return (
    <div className="wizard-status space-y-4">
      <div><CheckCircle2 size={40} className="wizard-status-ok" aria-hidden /><p className="wizard-status-title">{appDeploy?.phase === "healthy" ? "Deploy healthy" : `Plan ${plan.state}`}</p></div>
      <div className="wizard-status-badges"><Badge variant={appDeploy?.phase === "healthy" ? "success" : "warning"}>{appDeploy?.phase ?? plan.state}</Badge><Badge variant="neutral">{plan.app.version}</Badge></div>
      {appDeploy?.prUrl && <a href={appDeploy.prUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">Open pull request</a>}
      <div className="text-left">{plan.companion && <CompanionCard status={{ mode: plan.observability.mode, available: !!plan.capability, companion: plan.companion }} />}</div>
      {(appDeploy?.instanceId ?? plan.appInstanceId) && <Link className="btn btn-accent btn-sm" to={tenantLink(tenant, `resources/${appDeploy?.instanceId ?? plan.appInstanceId}`)}>View resource instance</Link>}
    </div>
  );
}

export function DeployWizardPage() {
  const { tenant } = useTenant();
  const { token } = useAuth();
  const { itemId: legacyItemId, source, name: routeName } = useParams<{ itemId?: string; source?: string; name?: string }>();
  const itemId = itemRouteID({ itemId: legacyItemId, source, name: routeName });
  const [searchParams] = useSearchParams();
  const version = searchParams.get("version") ?? "";
  const [idempotencyKey] = React.useState(() => crypto.randomUUID());

  const item = useAsyncResource((token) => getCatalogItem(token, itemId!), [itemId]);
  const repos = useAsyncResource((token) => listGitRepos(token, tenant), [tenant]);
  const teams = useAsyncResource((token) => listTeams(token, tenant), [tenant]);
  const initialRequest = React.useCallback((): DeploymentPlanRequest => ({
    operation: "deploy",
    source: { kind: "catalog", itemId: itemId!, ...(version ? { version } : {}) },
    deployment: { targetId: "", targetRevision: 0, spec: {} },
    observability: { mode: "provision" }, idempotencyKey,
  }), [itemId, version, idempotencyKey]);
  const initialPreflight = useAsyncResource((token) => preflightDeploymentPlan(token, tenant, initialRequest()), [tenant, initialRequest]);

  const [step, setStep] = React.useState(0);
  const [name, setName] = React.useState("");
  const [targetId, setTargetId] = React.useState("");
  const [namespace, setNamespace] = React.useState("default");
  const [ownerTeam, setOwnerTeam] = React.useState("");
  const [repoId, setRepoId] = React.useState("");
  const [nameError, setNameError] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<unknown>(null);
  const [policyDenial, setPolicyDenial] = React.useState<{ reason: string; remediation?: string } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [planId, setPlanId] = React.useState<string | null>(null);
  const [observability, setObservability] = React.useState<ObservabilityInput>({ mode: "skip" });
  const [reviewPreflight, setReviewPreflight] = React.useState<DeploymentPreflight | null>(null);
  const [formData, setFormData] = React.useState<Record<string, unknown>>({});
  const formRef = React.useRef<SchemaFormHandle>(null);

  const defaultRepoId = repos.data?.find((repo) => repo.isDefault)?.id ?? "";
  const effectiveRepoId = repoId || defaultRepoId;

  const itemData = item.data;
  const selectedVersion = itemData?.versions.find((v) => v.version === (version || itemData.latestVersion || ""));
  const schemaSource = reviewPreflight?.schema ?? initialPreflight.data?.schema ?? itemData?.schema ?? EMPTY_OBJECT;
  const hintsSource = reviewPreflight?.uiHints ?? initialPreflight.data?.uiHints ?? itemData?.uiHints ?? EMPTY_OBJECT;
  const schema = React.useMemo(() => applyHintsToSchema(schemaSource as Record<string, unknown>, hintsSource as never), [schemaSource, hintsSource]);
  const uiSchema = React.useMemo(() => hintsToUiSchema(hintsSource as never), [hintsSource]);

  if (item.error) return <Alert variant="danger">Failed to load catalog item: {item.error.message}</Alert>;
  if (!itemData || !schema) return <div className="overview-card-skeleton" aria-busy="true"><Spinner size="md" /></div>;
  const pinned = version || itemData.latestVersion || "";

  const next = async () => {
    if (!name) { setNameError("Instance name is required."); return; }
    if (!NAME_PATTERN.test(name)) { setNameError("Use lowercase letters, numbers, and dashes (e.g. orders-db)."); return; }
    if (!targetId) { setSubmitError("Select a target cluster."); return; }
    if (!initialPreflight.data) { setSubmitError("Observability preflight unavailable. Retry before continuing."); return; }
    if (!formRef.current?.validate()) return;
    setNameError(null);
    setSubmitError(null);
    setSubmitting(true);
    try {
      const target = initialPreflight.data?.deploymentTargets?.find((candidate) => candidate.resourceRef.id === targetId);
      const preflight = await preflightDeploymentPlan(token, tenant, {
        ...initialRequest(),
        deployment: { targetId: target?.id ?? "", targetRevision: target?.revision ?? 0, repoId: effectiveRepoId || undefined, name, namespace, ownerTeam, spec: formData },
        observability,
      });
      setReviewPreflight(preflight);
      setStep(1);
    } catch (err) {
      setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async () => {
    if (!reviewPreflight) return;
    setSubmitting(true);
    setSubmitError(null);
    setPolicyDenial(null);
    try {
      const plan = await submitDeploymentPlan(token, tenant, {
        operation: "deploy", source: reviewPreflight.plan.source, deployment: reviewPreflight.plan.deployment,
        observability: reviewPreflight.plan.observability, planFingerprint: reviewPreflight.plan.planFingerprint, idempotencyKey,
      });
      setPlanId(plan.id);
      setStep(2);
    } catch (err) {
      if (err instanceof ApiError && err.isPolicyDenial) setPolicyDenial({ reason: err.message, remediation: err.remediation });
      else setSubmitError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const targetName = initialPreflight.data?.deploymentTargets?.find((target) => target.resourceRef.id === targetId)?.name ?? targetId;
  const itemPath = tenantLink(tenant, `catalog/${itemData.id}`);
  const reviewSubmitLabel = itemData.approvalPolicy !== "auto"
    ? "Submit for approval"
    : reviewPreflight?.plan.observability.mode === "provision"
      ? "Deploy with observability"
      : "Deploy application";
  return (
    <div className={`wizard deploy-wizard${initialPreflight.data?.plan.capability ? " wizard-observability" : ""}`}>
      <PageHeader
        breadcrumb={
          <Link to={itemPath} className="breadcrumb-back" aria-label="Back to catalog item">
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Deliver / Catalog / Deploy</span>
          </Link>
        }
        title={`Deploy ${itemData.displayName}`}
      />
      <Stepper steps={STEPS} current={step} />
      {step === 0 && <div className="deploy-wizard-meta">
        <span className="mono-label">Version {pinned}</span>
        <SourceBadge source={itemData.source} sourceId={itemData.sourceId} trustTier={itemData.trustTier} unsigned={itemData.unsigned} />
        {selectedVersion?.artifactDigest && <span className="mono-caption deploy-wizard-digest" title={selectedVersion.artifactDigest}>Digest: {selectedVersion.artifactDigest}</span>}
      </div>}

      {step === 0 && <Card><div className="card-header"><h2 className="mono-label">Configure</h2></div><div className="card-body wizard-body">
        <Input id="instance-name" label="Instance name" value={name} onChange={setName} placeholder="orders-db" error={nameError ?? undefined} />
        <div className="form-group"><label htmlFor="target-cluster" className="form-label">Target cluster</label><select id="target-cluster" className="select-native" value={targetId} onChange={(event) => setTargetId(event.target.value)}><option value="">Select a cluster…</option>{initialPreflight.data?.deploymentTargets?.map((target) => <option key={target.id} value={target.resourceRef.id}>{target.name}</option>)}</select></div>
        {observability.mode === "provision" && <><Input id="instance-namespace" label="Namespace" value={namespace} onChange={setNamespace} /><div className="form-group"><label htmlFor="owner-team" className="form-label">Owning team for folder access</label><select id="owner-team" className="select-native" value={ownerTeam} onChange={(event) => setOwnerTeam(event.target.value)}><option value="">Select a team…</option>{teams.data?.map((team) => <option key={team.id} value={team.name}>{team.displayName}</option>)}</select></div></>}
        {repos.data && repos.data.length > 0 && <RepoPicker repos={repos.data} teams={(teams.data ?? []).map((t) => ({ id: t.id, displayName: t.displayName }))} selectedId={effectiveRepoId} onSelect={setRepoId} />}
        <SchemaForm ref={formRef} schema={schema} uiSchema={uiSchema} formData={formData} onChange={setFormData} />
        <ObservabilityPlanSection preflight={initialPreflight.data} value={observability} onChange={setObservability} loading={initialPreflight.loading} error={initialPreflight.error?.message} onRetry={() => { setSubmitError(null); initialPreflight.refetch(); }} />
        {submitError != null && <ActionErrorNotice error={submitError} fallback="Observability preflight unavailable" />}
        <div className="wizard-actions"><Link to={itemPath} className="btn btn-secondary">Cancel</Link><Button variant={observability.mode === "provision" ? "glow-accent" : "accent"} onClick={next} disabled={submitting || initialPreflight.loading}>{submitting ? "Checking exact app metadata…" : "Next"}</Button></div>
      </div></Card>}

      {step === 1 && reviewPreflight && <Card><div className="card-header"><h2 className="mono-label">Review</h2></div><div className="card-body wizard-body">
        <dl className="wizard-review"><dt>Name</dt><dd>{name}</dd><dt>Catalog item</dt><dd>{itemData.displayName}</dd><dt>Version</dt><dd>{reviewPreflight.plan.app.version}</dd>{selectedVersion?.packageVersion && <><dt>Package version</dt><dd>{selectedVersion.packageVersion}</dd></>}{itemData.sourceState && <><dt>Source health</dt><dd>{itemData.sourceState === "stale" ? "Stale source" : itemData.sourceState}</dd></>}<dt>Target cluster</dt><dd>{targetName}</dd>{effectiveRepoId && reviewPreflight.plan.capability && <><dt>Repository</dt><dd>{repos.data?.find((repo) => repo.id === effectiveRepoId)?.name ?? effectiveRepoId}</dd></>}<dt>Target revision</dt><dd>{reviewPreflight.plan.deployment.targetRevision}</dd><dt>Plan fingerprint</dt><dd className="break-all">{reviewPreflight.plan.planFingerprint}</dd></dl>
        <ObservabilityReviewSection preflight={reviewPreflight} />
        {itemData.approvalPolicy !== "auto" && <Alert variant="info">Production policy: this deploy will be routed to the approvals queue.</Alert>}
        {reviewPreflight.plan.observability.mode !== "provision" && <pre className="code-block">{JSON.stringify(formData, null, 2)}</pre>}
        {policyDenial && <PolicyDenialNotice reason={policyDenial.reason} remediation={policyDenial.remediation} />}
        {submitError != null && <ActionErrorNotice error={submitError} fallback="Failed to create deploy" />}
        <div className="wizard-actions"><Button variant="secondary" onClick={() => setStep(0)}>Back</Button><Button variant={reviewPreflight.plan.observability.mode === "provision" ? "glow-accent" : "accent"} onClick={submit} disabled={submitting}>{submitting ? "Submitting…" : reviewSubmitLabel}</Button></div>
      </div></Card>}
      {step === 2 && planId && <Card><div className="card-header"><h2 className="mono-label">Deploy status</h2></div><div className="card-body"><PlanStatus planId={planId} /></div></Card>}
    </div>
  );
}
