import { ExternalLink } from "lucide-react";
import { Alert, Badge, Button } from "7k-design-system/react";
import type { components } from "@/api/__generated__/schema";
import { ObservabilityPin } from "./details";
import { observabilitySelection } from "./utils";

type InstanceObservability = components["schemas"]["InstanceObservability"];
type VerificationResult = components["schemas"]["VerificationResult"];

export interface CompanionCardProps {
  status: InstanceObservability;
  onProvision?: () => void;
  onRecheck?: () => void;
  onRetryVerification?: () => void;
}

const stateCopy: Record<string, string> = {
  blocked_external_gate: "Intent only—no approval, Git write, instance, verification, or automatic resume. Recheck gate after renderer availability.",
  approval_pending: "Companion approval is pending and remains independent of application approval.",
  waiting_for_app: "Wait for the application instance ID or generated app commit.",
  render_pending: "Approved intent awaits the target-bound baseline pull request.",
  deploying: "The real companion is syncing. KRO/ArgoCD health does not unlock links.",
  verification_pending: "The healthy companion awaits current folder, dashboard, datasource, access, and rule verification.",
  verification_failed: "Verification failed. Previous evidence is invalid; retry when allowed.",
  expired: "Verification has expired. Run fresh verification.",
  stale: "The app, pack, target, or capability changed. Review changes and reverify.",
  unavailable: "The target or verification is unavailable.",
  revoked: "The target grant was revoked.",
  cancelled: "Provisioning was cancelled.",
};

function stateVariant(state: string): "success" | "danger" | "warning" | "neutral" {
  if (["ready", "passed", "pass", "success"].includes(state)) return "success";
  if (state === "verification_failed" || state === "failed" || state === "revoked") return "danger";
  if (state === "cancelled") return "neutral";
  return "warning";
}

function VerificationEvidence({ verification }: { verification: VerificationResult }) {
  const { checks, run } = verification;
  const evidence = [
    { key: "folder", label: `Folder · ${checks.folder.name}`, state: checks.folder.state },
    ...(checks.dashboards ?? []).map((check) => ({
      key: `dashboard-${check.uid}`,
      label: `Dashboard · ${check.title} (${check.uid})`,
      state: check.state,
    })),
    ...(checks.datasources ?? []).map((check) => ({
      key: `datasource-${check.logical}-${check.name}`,
      label: `Datasource · ${check.name} (${check.type})`,
      state: check.state,
    })),
    { key: "access", label: `Team access · ${checks.access.team}`, state: checks.access.state },
    ...(checks.rules ?? []).map((check) => ({
      key: `rule-${check.file}-${check.evaluation}`,
      label: `Rule · ${check.file} (${check.evaluation})`,
      state: check.state,
    })),
  ];

  return (
    <div className="flex flex-col gap-2" aria-label="Verification evidence">
      <h3 className="font-medium">Verification evidence</h3>
      <dl className="wizard-review">
        <dt>Run</dt>
        <dd className="break-all">{run.id} · attempt {run.attempt}</dd>
        <dt>Finished</dt>
        <dd>{run.finishedAt}</dd>
        <dt>Expires</dt>
        <dd>{verification.expiresAt}</dd>
      </dl>
      <ul className="flex flex-col gap-2">
        {evidence.map((check) => (
          <li key={check.key} className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 break-all text-sm">{check.label}</span>
            <Badge variant={stateVariant(check.state)}>{check.state}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CompanionCard({ status, onProvision, onRecheck, onRetryVerification }: CompanionCardProps) {
  if (!status.available) {
    return <Alert variant="neutral">{status.reason || "This exact app version has no signed observability metadata."}</Alert>;
  }
  const companion = status.companion;
  if (!companion) {
    return (
      <div className="observability-actions flex flex-col gap-3">
        <p>No companion is created.</p>
        {status.mode === "skip" && onProvision && <Button variant="secondary" onClick={onProvision}>Provision observability</Button>}
      </div>
    );
  }

  const ready = companion.state === "ready";
  const links = ready ? companion.links ?? [] : [];
  const selection = observabilitySelection(companion.targetSelection);
  const copy = stateCopy[companion.state];

  return (
    <section className="observability-companion flex flex-col gap-3" aria-label="Observability companion">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={stateVariant(companion.state)}>{companion.state}</Badge>
        {!ready && <Badge variant="neutral">LINKS 0</Badge>}
      </div>
      {copy && <p>{copy}</p>}
      {companion.reason && companion.reason !== copy && <p className="text-sm text-[var(--text-secondary)]">{companion.reason}</p>}

      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0"><span className="text-xs text-[var(--text-secondary)]">Generation</span><p>{companion.generation}</p></div>
        <div className="min-w-0"><span className="text-xs text-[var(--text-secondary)]">Target</span><p className="break-all">{companion.targetId} · revision {companion.targetRevision}</p></div>
        <div className="col-span-2 min-w-0 rounded bg-[var(--bg-raised)] p-3">
          <span className="text-xs text-[var(--text-secondary)]">Application pin</span>
          <p className="break-all">{companion.appRevision}</p>
          <code className="block break-all text-xs">{companion.appSourceDigest}</code>
        </div>
        <div className="col-span-2 min-w-0"><ObservabilityPin label="Observability pack" pin={companion.pack} /></div>
        {(selection.folder || selection.datasource || selection.evaluation) && <dl className="wizard-review col-span-2">
          {selection.folder && <><dt>Folder</dt><dd className="break-all">{selection.folder}</dd></>}
          {selection.datasource && <><dt>Datasource</dt><dd className="break-all">{selection.datasource}</dd></>}
          {selection.evaluation && <><dt>Evaluation</dt><dd>{selection.evaluation}</dd></>}
        </dl>}
      </div>

      {companion.verification && <VerificationEvidence verification={companion.verification} />}

      <div className="observability-actions flex flex-wrap gap-2">
        {companion.state === "blocked_external_gate" && onRecheck && <Button variant="secondary" onClick={onRecheck}>Recheck gate</Button>}
        {companion.state === "verification_failed" && onRetryVerification && <Button variant="secondary" onClick={onRetryVerification}>Retry verification</Button>}
      </div>

      {links.length > 0 && <ul className="flex flex-col gap-2">{links.map((link) => <li key={link.uid}><a className="flex min-w-0 items-center gap-2 break-all" href={link.url} target="_blank" rel="noreferrer" aria-label={`Open ${link.title} on Grafana (new tab)`}><ExternalLink size={16} className="shrink-0" aria-hidden />{link.title}</a></li>)}</ul>}
    </section>
  );
}
