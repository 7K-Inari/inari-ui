import { Alert, Badge } from "7k-design-system/react";
import type { components } from "@/api/__generated__/schema";
import { ObservabilityCompatibility, ObservabilityPin } from "./details";
import { observabilitySelection } from "./utils";

type Preflight = components["schemas"]["Preflight"];

export function ObservabilityReviewSection({ preflight }: { preflight: Preflight }) {
  const { plan } = preflight;
  const { capability } = plan;
  const { mode, pack, target } = plan.observability;
  if (mode === "none" || (!capability && mode !== "skip")) return null;

  const selection = observabilitySelection(target?.selection);
  const targetName = preflight.monitoringTargets?.find((candidate) => candidate.id === target?.id)?.name ?? target?.id;

  if (mode === "skip") {
    return (
      <section className="flex flex-col gap-3" aria-label="Observability review">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Observability</h3><Badge variant="neutral">skip</Badge></div>
        <Alert variant="neutral">No companion is created. Provision later from the resource instance.</Alert>
      </section>
    );
  }

  if (!capability) return null;
  const dashboardCount = capability.dashboards?.length ?? 0;
  const rules = capability.rules ?? [];
  const evaluation = rules.length === 1 ? `${rules[0].evaluation} ` : "";
  return (
    <section className="flex flex-col gap-3" aria-label="Observability review">
      <dl className="wizard-review">
        <dt>Observability</dt>
        <dd>Provision · {dashboardCount} dashboards · {rules.length} {evaluation}rule group{rules.length === 1 ? "" : "s"}</dd>
        <dt>Monitoring target</dt>
        <dd>{targetName ?? "Not selected"}{target && ` · target rev${target.revision}`}</dd>
        {(selection.folder || selection.datasource || selection.evaluation) && <>
          <dt>Selection</dt>
          <dd className="break-all">{[selection.folder, selection.datasource, selection.evaluation && `${selection.evaluation} evaluation`].filter(Boolean).join(" · ")}</dd>
        </>}
      </dl>
      <div className="grid gap-3">
        <ObservabilityPin label="Application pin" pin={plan.app} />
        {pack && <ObservabilityPin label="Pack pin" pin={pack} />}
      </div>
      {pack && <ObservabilityCompatibility capability={capability} appVersion={plan.app.version} packVersion={pack.version} />}
      <Alert variant="warning"><span><span className="font-semibold">Two independent approval paths</span><br />Application and companion approvals are evaluated independently. Approval is pending after submit, and no companion renders before approval.</span></Alert>
      <p className="mono-caption break-all">PLAN REVIEWED {plan.updatedAt} · plan fingerprint {plan.planFingerprint}</p>
      <p className="text-sm text-[var(--text-secondary)]">The application starts first. The linked companion waits for app identity, its own approval, and the external renderer gate.</p>
    </section>
  );
}
