import { Alert, Button, Radio, Select } from "7k-design-system/react";
import type { components } from "@/api/__generated__/schema";
import {
  ObservabilityAssets,
  ObservabilityCompatibility,
  ObservabilityPin,
} from "./details";
import { observabilitySelection, type ObservabilitySelection } from "./utils";

type Preflight = components["schemas"]["Preflight"];
type ObservabilityInput = components["schemas"]["ObservabilityInput"];
type Target = components["schemas"]["Target"];
type GrafanaConfig = {
  evaluation?: string;
  folderPrefixes?: string[];
  datasources?: { name: string; type: string }[];
};

export interface ObservabilityPlanSectionProps {
  preflight: Preflight | null;
  value: ObservabilityInput;
  onChange: (value: ObservabilityInput) => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  variant?: "deploy" | "resource" | "template";
}

function targetConfig(target: Target | undefined): GrafanaConfig {
  return typeof target?.config === "object" && target.config !== null ? target.config as GrafanaConfig : {};
}

function defaultSelection(target: Target | undefined, current: ObservabilitySelection, orgSlug: string, appFolder: string): ObservabilitySelection {
  const config = targetConfig(target);
  return {
    folder: current.folder || `${orgSlug}/${appFolder}`,
    datasource: current.datasource || config.datasources?.[0]?.name || "",
    evaluation: config.evaluation || current.evaluation || "",
  };
}

export function ObservabilityPlanSection({ preflight, value, onChange, loading, error, onRetry, variant = "deploy" }: ObservabilityPlanSectionProps) {
  if (loading) {
    return <div className="space-y-3" aria-busy="true"><p>Checking exact app metadata…</p><div className="h-20 animate-none rounded bg-[var(--bg-raised)]" /></div>;
  }
  if (error) {
    return <Alert variant="danger"><div className="observability-actions flex flex-wrap items-center gap-3"><span>Observability preflight unavailable</span><span>{error}</span>{onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Retry</Button>}</div></Alert>;
  }
  if (!preflight) return null;

  const plan = preflight.plan;
  const capability = plan.capability;
  if (!capability) {
    return <Alert variant="neutral">This exact app version has no signed observability metadata.</Alert>;
  }

  const resource = variant === "resource";
  const template = variant === "template";
  const effective = value.mode === "provision"
    ? {
        ...value,
        pack: value.pack ?? plan.observability.pack ?? preflight.compatiblePacks?.[0],
        target: value.target ?? plan.observability.target,
      }
    : value;
  const selectedTarget = preflight.monitoringTargets?.find((target) => target.id === effective.target?.id);
  const selection = observabilitySelection(effective.target?.selection);
  const config = targetConfig(selectedTarget);
  const folderOptions = Array.from(new Set([...(config.folderPrefixes ?? []), selection.folder ?? ""])).filter(Boolean);

  const chooseMode = (mode: string) => {
    if (mode === "provision") {
      onChange({
        mode,
        pack: effective.pack ?? plan.observability.pack ?? preflight.compatiblePacks?.[0],
        target: effective.target ?? plan.observability.target,
      });
    } else {
      onChange({ mode: "skip" });
    }
  };
  const chooseTarget = (id: string) => {
    const target = preflight.monitoringTargets?.find((candidate) => candidate.id === id);
    const nextSelection = defaultSelection(target, {}, plan.orgSlug, capability.folder);
    onChange({ ...effective, mode: "provision", target: { id, revision: target?.revision ?? 0, selection: nextSelection } });
  };
  const updateSelection = (patch: ObservabilitySelection) => {
    if (!effective.target) return;
    onChange({ ...effective, mode: "provision", target: { ...effective.target, selection: { ...selection, ...patch } } });
  };

  const pins = <>
    <ObservabilityPin label={resource ? "Original application pin" : template ? "Template pin" : "Application pin"} pin={plan.app} />
    {effective.pack && <ObservabilityPin label="Compatible pack pin" pin={effective.pack} />}
  </>;
  const compatibility = effective.pack && (preflight.compatiblePacks?.length ?? 0) > 0 && (
    <ObservabilityCompatibility capability={capability} appVersion={plan.app.version} packVersion={effective.pack.version} subject={template ? "template" : "app"} />
  );
  const assets = <ObservabilityAssets capability={capability} heading={resource ? "Included assets" : template ? "Included in this exact template version" : "Included in this exact app version"} showCounts={!resource} />;

  const packSelect = <div><label className="mono-label mb-1 block" htmlFor="observability-pack">Compatible pack</label><Select id="observability-pack" value={effective.pack?.version ?? ""} onChange={(event) => onChange({ ...effective, mode: "provision", pack: preflight.compatiblePacks?.find((pack) => pack.version === event.target.value) })}>{preflight.compatiblePacks?.map((pack) => <option key={pack.itemId + pack.version} value={pack.version}>{pack.itemId} · {pack.version}</option>)}</Select></div>;
  const targetSelect = <div><label className="mono-label mb-1 block" htmlFor="observability-target">Monitoring target</label><Select id="observability-target" value={effective.target?.id ?? ""} onChange={(event) => chooseTarget(event.target.value)}><option value="">Select a monitoring target…</option>{preflight.monitoringTargets?.map((target) => <option key={target.id} value={target.id}>{target.name} · revision {target.revision}</option>)}</Select></div>;
  const folderSelect = <div><label className="mono-label mb-1 block" htmlFor="observability-folder">Folder</label><Select id="observability-folder" value={selection.folder ?? ""} onChange={(event) => updateSelection({ folder: event.target.value })}>{folderOptions.map((folder) => <option key={folder} value={folder}>{folder}</option>)}</Select></div>;
  const datasourceSelect = <div><label className="mono-label mb-1 block" htmlFor="observability-datasource">Datasource</label><Select id="observability-datasource" value={selection.datasource ?? ""} onChange={(event) => updateSelection({ datasource: event.target.value })}>{config.datasources?.map((datasource) => <option key={datasource.name} value={datasource.name}>{datasource.name} · {datasource.type}</option>)}</Select></div>;
  const evaluationSelect = <div><label className="mono-label mb-1 block" htmlFor="observability-evaluation">Rule evaluation</label><Select id="observability-evaluation" value={selection.evaluation ?? config.evaluation ?? ""} disabled><option>{selection.evaluation ?? config.evaluation}</option></Select></div>;

  const targetControls = value.mode === "provision" && (preflight.compatiblePacks?.length ?? 0) > 0 && (
    <div className="grid gap-3">
      {packSelect}
      {targetSelect}
      {effective.target && (resource
        ? <>{folderSelect}{datasourceSelect}{evaluationSelect}</>
        : <><div className="grid gap-3 md:grid-cols-2">{folderSelect}{datasourceSelect}</div>{evaluationSelect}</>)}
    </div>
  );

  const stateAlerts = <>
    {value.mode === "skip" && <Alert variant="neutral">No companion is created. Provision later from the resource instance.</Alert>}
    {value.mode === "provision" && !preflight.monitoringTargets?.length && <Alert variant="warning">No eligible monitoring target. Deploy without observability or request a platform grant.</Alert>}
    {value.mode === "provision" && !preflight.compatiblePacks?.length && <Alert variant="warning">No compatible observability pack matches the required version range and render contract.</Alert>}
    {value.mode === "provision" && !plan.gate.companionRendering && <Alert variant="info">blocked_external_gate: intent only; no approval, Git write, instance, verification, or automatic resume. Recheck gate after platform renderer availability is confirmed.</Alert>}
  </>;
  const approvalAlert = value.mode === "provision" && plan.gate.companionRendering && (template
    ? <Alert variant="info"><span><span className="font-semibold">Waiting for generated app identity</span><br />The scaffold starts first. No companion is rendered merely because a repository exists; the plan retains the template digest and generated app commit SHA.</span></Alert>
    : <Alert variant="info"><span><span className="font-semibold">{resource ? "Approval follows target policy" : "Approval required"}</span><br />The companion uses the target&apos;s bound baseline pull request and requires target-policy approval before rendering. Application approval remains separate.</span></Alert>);

  if (resource) {
    return (
      <section className="flex flex-col gap-4" aria-label="Observability deployment options">
        <div><h3 className="text-lg font-medium">Provision observability</h3><p className="text-sm text-[var(--text-secondary)]">The original deployment skipped this optional companion. Provision it now using the original app pin — never latest.</p></div>
        <div className="grid gap-3 md:grid-cols-2">{pins}</div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3">{assets}{compatibility}<p className="text-sm text-[var(--text-secondary)]">Later provisioning requires a fresh preflight and provision grant. An already-active companion replaces this form with status.</p></div>
          <div className="min-w-0">{targetControls}</div>
        </div>
        {stateAlerts}
        {approvalAlert}
        <p className="text-sm text-[var(--text-secondary)]">No links are shown after submit. They appear here only after current target-side verification passes.</p>
      </section>
    );
  }

  const optionClass = (selected: boolean) => `flex min-h-[90px] flex-col gap-2 rounded border p-4 ${selected ? "border-[var(--brand-primary)] bg-[var(--brand-primary-subtle)]" : "border-[var(--border-default)] bg-[var(--bg-elevated)]"}`;
  return (
    <section className="flex flex-col gap-3" aria-label="Observability deployment options">
      <div>
        <h3 className="mono-label">{template ? "Observability for generated app" : "Observability"}</h3>
        <p className="text-sm text-[var(--text-secondary)]">{template ? "This component template declares dashboards and rules. Pure scaffolds do not show this section." : "Dashboards and alert rules are optional. Skipping never blocks the application deployment."}</p>
        <p className="break-all font-mono text-xs text-[var(--text-secondary)]">{template ? "TEMPLATE" : "APPLICATION"} {plan.app.itemId} · v{plan.app.version}{plan.deployment.targetId && ` · ${plan.deployment.targetId}`}{plan.deployment.repoId && ` · repo ${plan.deployment.repoId}`}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className={optionClass(value.mode === "provision")}>
          <Radio name="observability-mode" value="provision" checked={value.mode === "provision"} onChange={() => chooseMode("provision")} label="Provision" disabled={!preflight.monitoringTargets?.length || !preflight.compatiblePacks?.length} />
          <span className="text-sm text-[var(--text-secondary)]">Create a linked companion into an entitled Grafana target.</span>
        </label>
        <label className={optionClass(value.mode === "skip")}>
          <Radio name="observability-mode" value="skip" checked={value.mode === "skip"} onChange={() => chooseMode("skip")} label="Skip for now" />
          <span className="text-sm text-[var(--text-secondary)]">Provision later from the resource instance. No companion is created.</span>
        </label>
      </div>
      {assets}
      <div className="grid gap-3">{pins}</div>
      {compatibility}
      {stateAlerts}
      {targetControls}
      {approvalAlert}
      {value.mode === "provision" && <p className="text-sm text-[var(--text-secondary)]">No Grafana links appear before verified readiness.</p>}
    </section>
  );
}
