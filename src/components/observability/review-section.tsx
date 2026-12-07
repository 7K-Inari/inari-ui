import { Alert, Badge } from "7k-design-system/react";
import type { components } from "@/api/__generated__/schema";
import { ObservabilityAssets, ObservabilityPin } from "./details";
import { observabilitySelection } from "./utils";

type Preflight = components["schemas"]["Preflight"];

export function ObservabilityReviewSection({ preflight }: { preflight: Preflight }) {
  const { plan } = preflight;
  const { capability } = plan;
  const { mode, pack, target } = plan.observability;
  if (mode === "none" || (!capability && mode !== "skip")) return null;

  const selection = observabilitySelection(target?.selection);
  const targetName = preflight.monitoringTargets?.find((candidate) => candidate.id === target?.id)?.name ?? target?.id;

  return (
    <section className="flex flex-col gap-3" aria-label="Observability review">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">Observability</h3>
        <Badge variant={mode === "provision" ? "info" : "neutral"}>{mode}</Badge>
      </div>

      {mode === "skip" && (
        <Alert variant="neutral">No companion is created. Provision later from the resource instance.</Alert>
      )}

      {mode === "provision" && capability && (
        <>
          <ObservabilityAssets capability={capability} heading="Included observability assets" />
          <dl className="wizard-review">
            <dt>Monitoring target</dt>
            <dd>{targetName ?? "Not selected"}</dd>
            {target && <>
              <dt>Monitoring target revision</dt>
              <dd>{target.revision}</dd>
            </>}
            {selection.folder && <>
              <dt>Folder</dt>
              <dd className="break-all">{selection.folder}</dd>
            </>}
            {selection.datasource && <>
              <dt>Datasource</dt>
              <dd className="break-all">{selection.datasource}</dd>
            </>}
            {selection.evaluation && <>
              <dt>Evaluation</dt>
              <dd>{selection.evaluation}</dd>
            </>}
          </dl>
          <div className="grid gap-3 md:grid-cols-2">
            <ObservabilityPin
              label="Application pin"
              pin={plan.app}
              compatibility={capability.minimumAppVersion}
            />
            {pack && <ObservabilityPin
              label="Observability pack"
              pin={pack}
              compatibility={capability.observabilityPack.versionRange}
            />}
          </div>
        </>
      )}
    </section>
  );
}
