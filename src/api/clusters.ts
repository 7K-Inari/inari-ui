import { API_BASE_URL, ApiError, apiErrorFromResponse, apiFetch } from "@/api/client";
import { config } from "@/config";
import type { components, operations } from "@/api/__generated__/schema";
import type {
  Capability,
  CapabilityKind,
  ClusterDetail,
  ClusterStatus,
  ClusterSummary,
  CreateClusterResponse,
  ManagementMode,
} from "@/api/types";
import { resolveTenant } from "@/tenant/current";

// Server REST surface (inari-server, Huma): tenant slug in the path —
// /api/v1/tenants/{org}/clusters/... Detail helpers fall back to the active
// tenant context when no explicit tenant is passed.
// Server shapes come from the huma-generated OpenAPI contract (pinned
// snapshot in openapi/openapi.yaml); UI view models stay in @/api/types.
function tenantPath(tenant: string): string {
  return `/tenants/${encodeURIComponent(tenant)}`;
}

type ServerCluster = components["schemas"]["Cluster"];
type ServerCapability = components["schemas"]["Capability"];
type ListClustersOutputBody = components["schemas"]["SemanticClusterListOutputBody"];
type ClusterOutputBody = components["schemas"]["ClusterOutputBody"];
type ListCapabilitiesOutputBody = components["schemas"]["ListCapabilitiesOutputBody"];
export type CreateClusterRequest = components["schemas"]["CreateClusterInputBody"];

// Shared health derivation used by the cluster list and the overview
// dashboard card — both must agree on the state → status mapping.
export function clusterHealth(state: string): ClusterStatus {
  switch (state) {
    case "active":
      return "connected";
    case "degraded":
      return "degraded";
    case "pending_registration":
      return "pending";
    case "pending_approval":
      return "pending_approval";
    case "cordoned":
      return "cordoned";
    case "revoked":
      return "revoked";
    case "decommissioned":
      return "decommissioned";
    default:
      return "disconnected";
  }
}

function mapCluster(c: ServerCluster): ClusterDetail {
  return {
    id: c.id,
    name: c.name,
    tenant: c.orgId,
    status: clusterHealth(c.state),
    k8sVersion: c.kubernetesVersion ?? null,
    labels: c.labels ?? {},
    capabilityCount: 0, // not part of the list payload; the detail page loads capabilities
    lastSeenAt: c.lastSeenAt ?? null,
    createdAt: c.createdAt,
  };
}

function managementMode(value: string): ManagementMode {
  return value === "observe" || value === "ignore" ? value : "adopt";
}

function mapCapability(c: ServerCapability): Capability {
  return {
    id: c.id,
    kind: c.kind as CapabilityKind,
    name: c.name,
    group: c.group ?? "",
    version: c.version ?? "",
    managementMode: managementMode(c.managementMode),
    updatedAt: c.lastSeenAt ?? c.firstSeenAt ?? "",
  };
}

export async function listClusters(
  token: string | undefined,
  tenant: string,
): Promise<ClusterSummary[]> {
  const res = await apiFetch<ListClustersOutputBody>(
    `${tenantPath(resolveTenant(tenant))}/clusters`,
    { token },
  );
  return (res.clusters ?? []).map(mapCluster);
}

export async function getCluster(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<ClusterDetail> {
  const res = await apiFetch<ClusterOutputBody>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}`,
    { token },
  );
  return mapCluster(res.cluster);
}

export async function getCapabilities(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<Capability[]> {
  const res = await apiFetch<ListCapabilitiesOutputBody>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/capabilities`,
    { token },
  );
  return (res.capabilities ?? []).map(mapCapability);
}

type AccessInfoResponse = components["schemas"]["AccessInfoOutputBody"];
export type ClusterAccessInfo = components["schemas"]["ClusterAccessInfo"];

type KubeconfigQuery = NonNullable<
  operations["getClusterKubeconfig"]["parameters"]["query"]
>;
export type KubeconfigMode = NonNullable<KubeconfigQuery["mode"]>;
export type KubeconfigGrantType = NonNullable<KubeconfigQuery["grantType"]>;

export interface KubeconfigDownloadOptions {
  mode?: KubeconfigMode;
  grantType?: KubeconfigGrantType;
  /** Apiserver URL, required by the server in direct mode. */
  server?: string;
}

// Secret-free OIDC inputs for building a kubelogin kubeconfig, plus tunnel
// availability and the platform feature-flag state (kubectlAccessEnabled).
export async function getAccessInfo(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<ClusterAccessInfo> {
  const res = await apiFetch<AccessInfoResponse>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/access-info`,
    { token },
  );
  return res.accessInfo;
}

// Server-side rendered kubeconfig (gateway or direct mode), downloaded as a
// file. apiFetch is JSON-oriented, so this fetches the blob itself to read
// the Content-Disposition filename and trigger the browser download.
export async function downloadKubeconfig(
  token: string | undefined,
  id: string,
  opts: KubeconfigDownloadOptions = {},
  tenant?: string,
): Promise<void> {
  const params = new URLSearchParams();
  if (opts.mode) params.set("mode", opts.mode);
  if (opts.grantType) params.set("grantType", opts.grantType);
  if (opts.server) params.set("server", opts.server);
  const query = params.toString();
  const path = `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/kubeconfig${query ? `?${query}` : ""}`;

  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { headers });
  } catch {
    throw new ApiError(0, "Network error: control plane unreachable");
  }
  if (!res.ok) throw await apiErrorFromResponse(res);

  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") ?? "";
  const match = /filename="?([^";]+)"?/.exec(disposition);
  const filename = match?.[1] ?? `kubeconfig-${id}.yaml`;

  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface TokenResponse {
  token: string;
  expiresAt: string;
}

export async function issueRegistrationToken(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<TokenResponse> {
  return apiFetch<TokenResponse>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/tokens`,
    { token, method: "POST" },
  );
}

export async function createCluster(
  token: string | undefined,
  tenant: string,
  body: CreateClusterRequest,
): Promise<CreateClusterResponse> {
  const org = resolveTenant(tenant);
  const created = await apiFetch<ClusterOutputBody>(
    `${tenantPath(org)}/clusters`,
    { token, method: "POST", body },
  );
  // Issue the one-time registration token so the wizard can show it once.
  const tok = await issueRegistrationToken(token, created.cluster.id, org);
  return {
    cluster: mapCluster(created.cluster),
    registrationToken: tok.token,
    tokenExpiresAt: tok.expiresAt,
    install: {
      helmCommand: buildHelmCommand(created.cluster.orgId, tok.token),
    },
  };
}

// The inari-agent chart requires the tenant ID, the control-plane address
// agents dial out to, and the one-time registration token. The gateway comes
// from runtime config (per-deployment), not a hardcoded URL. The chart
// (oci://ghcr.io/7k-inari/charts/inari-agent) is the single source of truth
// for what gets installed.
export function buildHelmCommand(orgID: string, registrationToken: string): string {
  return [
    "helm install inari-agent oci://ghcr.io/7k-inari/charts/inari-agent \\",
    `  --set config.tenantID=${orgID} \\`,
    `  --set config.controlPlane=${config.agentGatewayUrl} \\`,
    `  --set config.registrationToken=${registrationToken}`,
  ].join("\n");
}

// Cancels a pending registration. The server rejects deletes for clusters
// that already connected (409), so callers should only offer this for
// pending clusters and surface API errors.
export function deleteCluster(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<void> {
  return apiFetch<void>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}`,
    { token, method: "DELETE" },
  );
}

type ClusterResponse = components["schemas"]["ClusterOutputBody"];
type RebindBaselineRequest = components["schemas"]["RebindBaselineInputBody"];
type DecommissionRequest = components["schemas"]["DecommissionInputBody"];
type DecommissionResponse = components["schemas"]["DecommissionOutputBody"];

// Changes the registered GitOps repository used for this cluster's baseline.
// The contract does not expose the current binding on Cluster, so callers must
// not infer it from the organization default.
export async function rebindClusterBaseline(
  token: string | undefined,
  id: string,
  repoId: string,
  tenant?: string,
): Promise<ClusterDetail> {
  const res = await apiFetch<ClusterResponse>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/rebind-baseline`,
    {
      token,
      method: "POST",
      body: { repoId } satisfies RebindBaselineRequest,
    },
  );
  return mapCluster(res.cluster);
}

// Approves a cluster stuck in pending_approval (registration reviewed by an
// operator).
export async function approveCluster(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<ClusterDetail> {
  const res = await apiFetch<ClusterResponse>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/approve`,
    { token, method: "POST" },
  );
  return mapCluster(res.cluster);
}

// Cordons a cluster: it stays registered but is taken out of service for new
// deploys.
export async function cordonCluster(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<ClusterDetail> {
  const res = await apiFetch<ClusterResponse>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/cordon`,
    { token, method: "POST" },
  );
  return mapCluster(res.cluster);
}

export async function uncordonCluster(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<ClusterDetail> {
  const res = await apiFetch<ClusterResponse>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/uncordon`,
    { token, method: "POST" },
  );
  return mapCluster(res.cluster);
}

export interface DecommissionResult {
  cluster: ClusterDetail;
  drainedInstanceIds: string[];
}

// Decommissions a cluster: drains its Inari-managed instances, disables the
// cluster's identity, and marks it decommissioned (terminal). The server
// answers 409 when non-Inari-managed resources block the drain; retry with
// force to override.
export async function decommissionCluster(
  token: string | undefined,
  id: string,
  opts: { force?: boolean } = {},
  tenant?: string,
): Promise<DecommissionResult> {
  const body: DecommissionRequest = {};
  if (opts.force) body.force = true;
  const res = await apiFetch<DecommissionResponse>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/decommission`,
    { token, method: "POST", body },
  );
  return {
    cluster: mapCluster(res.cluster),
    drainedInstanceIds: res.drainedInstanceIds ?? [],
  };
}

// Revokes a cluster's credentials (its Keycloak client is disabled). The
// cluster disconnects immediately and must later be decommissioned.
export function revokeCluster(
  token: string | undefined,
  id: string,
  tenant?: string,
): Promise<void> {
  return apiFetch<void>(
    `${tenantPath(resolveTenant(tenant))}/clusters/${encodeURIComponent(id)}/revoke`,
    { token, method: "POST" },
  );
}
