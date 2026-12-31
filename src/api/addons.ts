import { apiFetch } from "@/api/client";
import type { components } from "@/api/__generated__/schema";
import { canonicalAddonAdoptPath } from "@/api/identity";
import { resolveTenant } from "@/tenant/current";

// Cluster addons (Feature C, M3W2): the console lists discovered + managed
// addons per cluster, adopts discovered releases into GitOps, edits
// version/values (committed direct or via PR), and enables prune explicitly.
//
export type AddonState = "discovered" | "adopting" | "managed" | "update_failed";
export type AddonDeployMode = "application" | "applicationset";
export type AddonSourceKind = "helm" | "kro" | "crossplane" | "manifests" | "kustomize";

type ServerHelmSource = components["schemas"]["HelmSource"];
type ServerAddonView = components["schemas"]["AddonView"];
type ServerClusterAddon = components["schemas"]["ClusterAddon"];
type ListAddonsOutputBody = components["schemas"]["SemanticAddonListOutputBody"];
type AdoptOutputBody = components["schemas"]["AdoptOutputBody"];

function addonState(value: string): AddonState {
  return value === "discovered" || value === "adopting" || value === "managed" || value === "update_failed"
    ? value
    : "update_failed";
}

function addonDeployMode(value: string): AddonDeployMode {
  return value === "applicationset" ? "applicationset" : "application";
}

function addonSourceKind(value: string): AddonSourceKind {
  return value === "helm" || value === "kro" || value === "crossplane" || value === "kustomize"
    ? value
    : "manifests";
}

function recordValue(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

export interface AddonDiscoveredMeta {
  releaseName: string | null;
  namespace: string | null;
  detectedVersion: string | null;
  chart: string | null;
}

export interface AddonViewModel {
  id: string;
  orgId: string;
  clusterId: string;
  isFleet: boolean;
  catalogItem: string;
  state: AddonState;
  deployMode: AddonDeployMode;
  repoId: string | null;
  repoPath: string | null;
  sourceKind: AddonSourceKind;
  helm: ServerHelmSource | null;
  chartVersion: string | null;
  values: Record<string, unknown>;
  argocdApp: string | null;
  health: string | null;
  sync: string | null;
  commitSha: string | null;
  prUrl: string | null;
  pruneEnabled: boolean;
  namespace: string | null;
  clusterSelector: Record<string, string>;
  discovered: AddonDiscoveredMeta | null;
  availableVersions: string[];
  createdAt: string;
  updatedAt: string;
}

export type AdoptAddonInput = components["schemas"]["AdoptInputBody"];
export type UpdateAddonInput = components["schemas"]["UpdateAddonInputBody"];

export interface AddonMutationResult {
  addon: AddonViewModel;
  commitSha: string | null;
  prUrl: string | null;
}

function mapDiscoveredMeta(value: unknown): AddonDiscoveredMeta | null {
  const raw = recordValue(value);
  if (Object.keys(raw).length === 0) return null;
  const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);
  return {
    releaseName: str(raw.releaseName),
    namespace: str(raw.namespace),
    detectedVersion: str(raw.detectedVersion),
    chart: str(raw.chart),
  };
}

function toViewModel(w: ServerAddonView | ServerClusterAddon): AddonViewModel {
  const availableVersions = "availableVersions" in w ? (w.availableVersions ?? []) : [];
  return {
    id: w.id,
    orgId: w.orgId,
    clusterId: w.clusterId,
    isFleet: w.clusterId === "*",
    catalogItem: w.catalogItem,
    state: addonState(w.state),
    deployMode: addonDeployMode(w.deployMode),
    repoId: w.repoId ?? null,
    repoPath: w.repoPath ?? null,
    sourceKind: addonSourceKind(w.source.kind),
    helm: w.source.helm ?? null,
    chartVersion: w.chartVersion ?? null,
    values: recordValue(w.values),
    argocdApp: w.argocdApp ?? null,
    health: w.health ?? null,
    sync: w.sync ?? null,
    commitSha: w.commitSha ?? null,
    prUrl: w.prUrl ?? null,
    pruneEnabled: w.pruneEnabled,
    namespace: w.namespace ?? null,
    clusterSelector: w.clusterSelector ?? {},
    discovered: mapDiscoveredMeta(w.discoveredMeta),
    availableVersions,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
  };
}

function toMutationResult(w: AdoptOutputBody): AddonMutationResult {
  return {
    addon: toViewModel(w.addon),
    commitSha: w.commitSha ?? null,
    prUrl: w.prUrl ?? null,
  };
}

function tenantPath(tenant: string): string {
  return `/tenants/${encodeURIComponent(tenant)}`;
}

// Lists discovered + managed addons for a cluster. The server already folds
// in fleet (ApplicationSet) rows whose selector matches the cluster's labels.
export async function listClusterAddons(
  token: string | undefined,
  clusterId: string,
  tenant?: string,
): Promise<AddonViewModel[]> {
  const res = await apiFetch<ListAddonsOutputBody>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(clusterId)}/addons`,
    { token },
  );
  return (res.addons ?? []).map(toViewModel);
}

// Adopts a discovered addon into GitOps: renders the Application /
// ApplicationSet into the target repo and commits per the repo's policy
// (decision 2: registered with prune OFF until explicitly enabled).
export async function adoptAddon(
  token: string | undefined,
  clusterId: string,
  catalogItem: string,
  body: AdoptAddonInput,
  tenant?: string,
): Promise<AddonMutationResult> {
  const res = await apiFetch<AdoptOutputBody>(
    `${tenantPath(resolveTenant(tenant))}${canonicalAddonAdoptPath(clusterId, catalogItem)}`,
    { token, method: "POST", body },
  );
  return toMutationResult(res);
}

// Re-renders and commits a version and/or values change (the CD loop). At
// least one field is required; the server answers 422 otherwise.
export async function updateAddon(
  token: string | undefined,
  addonId: string,
  body: UpdateAddonInput,
  tenant?: string,
): Promise<AddonMutationResult> {
  const res = await apiFetch<AdoptOutputBody>(
    `${tenantPath(resolveTenant(tenant))}/addons/${encodeURIComponent(addonId)}`,
    { token, method: "PATCH", body },
  );
  return toMutationResult(res);
}

// Explicit human action (decision 2): turns ArgoCD prune on for one addon.
// 409 when already enabled or not managed.
export async function enableAddonPrune(
  token: string | undefined,
  addonId: string,
  tenant?: string,
): Promise<AddonMutationResult> {
  const res = await apiFetch<AdoptOutputBody>(
    `${tenantPath(resolveTenant(tenant))}/addons/${encodeURIComponent(addonId)}/enable-prune`,
    { token, method: "POST" },
  );
  return toMutationResult(res);
}

export interface PartitionedAddons {
  managed: AddonViewModel[];
  discovered: AddonViewModel[];
}

export function partitionAddons(addons: AddonViewModel[]): PartitionedAddons {
  const managed: AddonViewModel[] = [];
  const discovered: AddonViewModel[] = [];
  for (const a of addons) {
    (a.state === "discovered" ? discovered : managed).push(a);
  }
  return { managed, discovered };
}
