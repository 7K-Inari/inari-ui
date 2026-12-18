import * as React from "react";
import { Alert, Button, Input, Modal, Radio, Select } from "7k-design-system/react";

import {
  adoptAddon,
  type AddonMutationResult,
  type AddonViewModel,
} from "@/api/addons";
import { getCatalogItem } from "@/api/catalog";
import { ApiError } from "@/api/client";
import { listClusters } from "@/api/clusters";
import { listGitRepos } from "@/api/git-repos";
import { useAsyncResource } from "@/api/hooks";
import { listTeams } from "@/api/tenants";
import { useAuth } from "@/auth/auth-context";
import { PolicyDenialNotice } from "@/components/policy-denial";
import { selectorMatches } from "@/pages/clusters/addons/addon-selector";
import { ValuesEditor } from "@/pages/clusters/addons/values-editor";
import { validateValuesText } from "@/pages/clusters/addons/values-editor-validation";
import { RepoPicker } from "@/pages/settings/org/git/repo-picker";
import { useTenant } from "@/tenant/tenant-context";

export interface AdoptAddonModalProps {
  addon: AddonViewModel | null;
  onClose: () => void;
  onAdopted: (result: AddonMutationResult) => void;
}

interface SelectorRow {
  key: string;
  value: string;
}

// Adopt dialog for discovered addons (Feature C): pick the GitOps repo
// (default = baseline), version, values, and deploy mode — this cluster via
// Application, or fleet-wide via ApplicationSet with a label selector.
export function AdoptAddonModal({ addon, onClose, onAdopted }: AdoptAddonModalProps) {
  if (!addon) return null;
  return <AdoptAddonModalForm key={addon.id} addon={addon} onClose={onClose} onAdopted={onAdopted} />;
}

type ActiveAdoptAddonModalProps = Omit<AdoptAddonModalProps, "addon"> & {
  addon: AddonViewModel;
};

function AdoptAddonModalForm({ addon, onClose, onAdopted }: ActiveAdoptAddonModalProps) {
  const { token } = useAuth();
  const { tenant } = useTenant();
  const [repoId, setRepoId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState("");
  const [valuesText, setValuesText] = React.useState("{}");
  const [namespace, setNamespace] = React.useState(addon.discovered?.namespace ?? "");
  const [deployMode, setDeployMode] = React.useState<"application" | "applicationset">(
    "application",
  );
  const [selectorRows, setSelectorRows] = React.useState<SelectorRow[]>([]);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);

  const repos = useAsyncResource((tok) => listGitRepos(tok, tenant), [tenant]);
  const teams = useAsyncResource((tok) => listTeams(tok, tenant), [tenant]);
  const clusters = useAsyncResource((tok) => listClusters(tok, tenant), [tenant]);
  const item = useAsyncResource(
    (tok) => getCatalogItem(tok, addon!.catalogItem, tenant),
    [addon?.catalogItem, tenant],
    { enabled: addon !== null },
  );

  // Defaults stay derived until the user explicitly overrides them.
  const defaultRepo = repos.data?.find((repo) => repo.isDefault) ?? repos.data?.[0];
  const effectiveRepoId = repoId ?? defaultRepo?.id ?? null;
  const effectiveVersion = version || item.data?.latestVersion || "";

  const versions = item.data?.versions ?? [];
  const schema = versions.find((v) => v.version === effectiveVersion)?.schema ?? item.data?.schema ?? null;
  const valuesState = validateValuesText(valuesText, schema);

  const selector: Record<string, string> = {};
  for (const row of selectorRows) {
    if (row.key && row.value) selector[row.key] = row.value;
  }
  const activeClusters = (clusters.data ?? []).filter(
    (c) => c.status === "connected" || c.status === "degraded",
  );
  const matchedClusters = activeClusters.filter((c) => selectorMatches(selector, c));
  const fleetEmpty = deployMode === "applicationset" && clusters.data !== null && matchedClusters.length === 0;

  const labelKeys = Array.from(
    new Set((clusters.data ?? []).flatMap((c) => Object.keys(c.labels))),
  ).sort();

  const canSubmit =
    !submitting &&
    effectiveRepoId !== null &&
    valuesState.errors.length === 0 &&
    valuesState.values !== null &&
    !fleetEmpty;

  const setRow = (i: number, patch: Partial<SelectorRow>) => {
    setSelectorRows((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || valuesState.values === null) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await adoptAddon(
        token,
        addon.clusterId,
        addon.catalogItem,
        {
          repoId: effectiveRepoId ?? undefined,
          version: effectiveVersion || undefined,
          values: valuesState.values,
          deployMode,
          ...(deployMode === "applicationset" ? { clusterSelector: selector } : {}),
          ...(namespace ? { namespace } : {}),
        },
        tenant,
      );
      onAdopted(result);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Failed to adopt addon"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open onClose={onClose} aria-label="Adopt addon into GitOps">
      <div className="decision-modal space-y-4 max-h-[85vh] overflow-y-auto pr-1">
        <div>
          <h2 className="mono-label">ADOPT INTO GITOPS</h2>
          <p className="text-lg font-semibold">{addon.catalogItem}</p>
          {addon.discovered && (
            <p className="text-sm u-muted">
              Discovered release {addon.discovered.releaseName ?? "unknown"}
              {addon.discovered.namespace ? ` in namespace ${addon.discovered.namespace}` : ""}
              {addon.discovered.detectedVersion
                ? ` (detected ${addon.discovered.detectedVersion})`
                : ""}
              . Adoption registers an ArgoCD app over the existing release with prune off.
            </p>
          )}
        </div>
        <form onSubmit={submit} className="space-y-4">
          {repos.data && (
            <RepoPicker
              repos={repos.data}
              teams={(teams.data ?? []).map((t) => ({ id: t.id, displayName: t.displayName }))}
              selectedId={effectiveRepoId}
              onSelect={setRepoId}
            />
          )}
          <div
            className="grid gap-4 sm:grid-cols-2"
            data-testid="adopt-version-namespace-grid"
          >
            <div className="space-y-1.5">
              <label className="form-label" htmlFor="adopt-version">
                Version
              </label>
              <Select
                id="adopt-version"
                value={effectiveVersion}
                onChange={(e) => setVersion(e.target.value)}
              >
                {effectiveVersion && !versions.some((v) => v.version === effectiveVersion) && (
                  <option value={effectiveVersion}>{effectiveVersion}</option>
                )}
                {versions.map((v) => (
                  <option key={v.version} value={v.version}>
                    {v.version} ({v.channel})
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="form-label" htmlFor="adopt-namespace">
                Namespace
              </label>
              <Input
                id="adopt-namespace"
                value={namespace}
                onChange={(v) => setNamespace(v)}
                placeholder="e.g. cert-manager"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="form-label" htmlFor="adopt-values">
              Values (YAML)
            </label>
            <ValuesEditor
              id="adopt-values"
              value={valuesText}
              schema={schema}
              onChange={setValuesText}
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="form-label">Deploy mode</legend>
            <Radio
              id="adopt-mode-app"
              name="deploy-mode"
              label="This cluster (Application)"
              checked={deployMode === "application"}
              onChange={() => setDeployMode("application")}
            />
            <Radio
              id="adopt-mode-appset"
              name="deploy-mode"
              label="Fleet-wide (ApplicationSet)"
              checked={deployMode === "applicationset"}
              onChange={() => setDeployMode("applicationset")}
            />
          </fieldset>
          {deployMode === "applicationset" && (
            <div className="space-y-2">
              <p className="form-label">Cluster selector</p>
              <p className="text-xs u-muted">
                Equality match on cluster labels, evaluated by Inari (not ArgoCD). Empty selector
                targets all clusters in the org.
              </p>
              {selectorRows.map((row, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Select
                    id={`adopt-selector-key-${i}`}
                    aria-label={`Selector key ${i + 1}`}
                    value={row.key}
                    onChange={(e) => setRow(i, { key: e.target.value })}
                  >
                    <option value="">label…</option>
                    {labelKeys.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </Select>
                  <Input
                    id={`adopt-selector-value-${i}`}
                    aria-label={`Selector value ${i + 1}`}
                    value={row.value}
                    onChange={(v) => setRow(i, { value: v })}
                    placeholder="value"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectorRows((rows) => rows.filter((_, j) => j !== i))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectorRows((rows) => [...rows, { key: "", value: "" }])}
              >
                Add label match
              </Button>
              <p className="text-sm" role="status">
                {clusters.data === null
                  ? "Loading clusters…"
                  : fleetEmpty
                    ? "Matches no active clusters — the server will reject this selector."
                    : `Matches ${matchedClusters.length} cluster${matchedClusters.length === 1 ? "" : "s"}: ${matchedClusters.map((c) => c.name).join(", ")}`}
              </p>
            </div>
          )}
          {error &&
            (error.isPolicyDenial ? (
              <PolicyDenialNotice reason={error.message} remediation={error.remediation} />
            ) : (
              <Alert variant="danger">{error.message}</Alert>
            ))}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" disabled={!canSubmit}>
              {submitting ? "Adopting…" : "Adopt into GitOps"}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
