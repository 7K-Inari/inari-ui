import { http, HttpResponse } from "msw";

import {
  accessInfoFor,
  approveClusterMock,
  capabilitiesFor,
  clearClusterFlagMock,
  clearPlatformFlagMock,
  clusterFlagsList,
  cordonClusterMock,
  decommissionClusterMock,
  findCluster,
  isDecommissionBlocked,
  listForTenant,
  platformFlagsList,
  registerCluster,
  removeCluster,
  revokeClusterMock,
  setClusterFlagMock,
  setPlatformFlagMock,
  uncordonClusterMock,
} from "@/mocks/fixtures";
import {
  createDeployMock,
  deleteResourceMock,
  findCatalogItem,
  findResource,
  instanceViewForDeploy,
  listCatalogItemsFiltered,
  listResourcesForTenant,
  pollDeployMock,
  rollbackResourceMock,
  updateResourceSpecMock,
  upgradeDiffFor,
  upgradeResourceMock,
} from "@/mocks/fixtures/catalog";
import {
  iamEffectivePage,
  iamPolicyPage,
  iamReconciliation,
  iamResourcePolicyPage,
  iamRoleBindingPage,
  iamRolePage,
  iamSimulation,
  mockIAMPlan,
} from "@/mocks/fixtures/iam";
import type { ApprovalRequest } from "@/api/approvals";
import type { CloudAccount } from "@/api/cloud-accounts";
import type { CreateClusterRequest } from "@/api/clusters";
import type { AgentChannel } from "@/api/fleet";
import type { TenantZone } from "@/api/zones";
import type {
  ClusterSummary,
  ClusterDetail,
  CreateDeployRequest,
  Deploy,
} from "@/api/types";
import {
  auditCsv,
  auditPageFor,
  createAccount,
  createZoneMock,
  decideApprovalMock,
  findAccount,
  listAccounts,
  listApprovalsFor,
  listPlatformResources,
  listZonesFor,
  pollZoneMock,
  providerConfigManifestFor,
  requestDecommissionMock,
  validateAccount,
} from "@/mocks/fixtures/m3";

import {
  addUiExtensionMock,
  cancelScaffoldRunMock,
  createClusterSetMock,
  createScaffoldRunMock,
  deleteClusterSetMock,
  findTemplateMock,
  getClusterSetMock,
  getRolloutMock,
  listAgentChannelMocks,
  listBackendExtensionMocks,
  listClusterSetMembersMock,
  listClusterSetMocks,
  listDriftMocks,
  listRolloutMocks,
  listRolloutTargetsMock,
  listTemplateMocks,
  listUiExtensionMocks,
  type WireRunIdentity,
  pollRolloutMock,
  pollScaffoldRunMock,
  retryScaffoldRunMock,
  removeUiExtensionMock,
  rollbackRolloutMock,
  scaffoldMockControl,
  selfExtensionPermissions,
  setAgentChannelMock,
} from "@/mocks/fixtures/m4";

import type { components } from "@/api/__generated__/schema";
import {
  addTeamMemberMock,
  assignPackMock,
  createPackMock,
  createTeamMock,
  decideExemptionMock,
  deleteOrgMemberMock,
  deleteTeamMock,
  evaluateMock,
  exemptionsFor,
  getOrgMock,
  gitConfigFor,
  connectGitProviderMock,
  disconnectGitProviderMock,
  gitConnectionsFor,
  gitProvidersFor,
  policyMockControl,
  listOrgsMock,
  orgMembersFor,
  grantPlatformAdminMock,
  packsFor,
  platformAdminsList,
  revokePlatformAdminMock,
  searchOrgMembers,
  tenantCapabilitiesProjection,
  patchOrgMock,
  policiesFor,
  putOrgMemberMock,
  recordRegistrationTokenMock,
  registrationTokensFor,
  removeTeamMemberMock,
  requestExemptionMock,
  revokeRegistrationTokenMock,
  setGitConfigMock,
  teamMembersFor,
  teamsFor,
  unassignPackMock,
  approvalConfigFor,
  createOidcClientMock,
  createSecretStoreMock,
  deleteOidcClientMock,
  deleteSecretStoreMock,
  findOidcClient,
  findSecretStore,
  oidcClientsFor,
  oidcScopesCatalog,
  putApprovalConfigMock,
  putClientScopesMock,
  secretStoreStatusFor,
  secretStoresFor,
  updateOidcClientMock,
  updateSecretStoreMock,
  deleteIdpProviderMock,
  domainClaimConflict,
  idpProviderFor,
  putIdpProviderMock,
  createNotificationEndpointMock,
  deleteNotificationEndpointMock,
  findNotificationEndpoint,
  notificationEndpointsFor,
  updateNotificationEndpointMock,
} from "@/mocks/fixtures/m6";
import type { NotificationEndpointInput } from "@/mocks/fixtures/m6";
import {
  findGitRepo,
  gitRepoRefCounts,
  gitReposFor,
  registerGitRepoMock,
  unregisterGitRepoMock,
  updateGitRepoMock,
  type RegisterGitRepoBody,
  type UpdateGitRepoBody,
} from "@/mocks/fixtures/git-repos";
import {
  addonsForCluster,
  adoptAddonMock,
  enablePruneMock,
  findAddon,
  updateAddonMock,
  type AdoptAddonBody,
  type UpdateAddonBody,
} from "@/mocks/fixtures/addons";
import type { OidcClientInput } from "@/api/identity";
import type { OidcProviderInput } from "@/api/idp";
import type {
  CreateSecretStoreInput,
  UpdateSecretStoreInput,
} from "@/api/secret-stores";
import {
  freshAdoption,
  instanceAdoption,
  organizationAdoption,
  unknownDora,
} from "@/mocks/fixtures/adoption";
import {
  appendRiceRevision,
  reachSnapshot,
  riceProposal,
  seedRiceRecord,
  type RiceMockRecord,
  type RiceProposalFixture,
  type RiceRevisionFixture,
} from "@/mocks/fixtures/rice";

type CreatePackInputBody = components["schemas"]["CreatePackInputBody"];
type AssignPackInputBody = components["schemas"]["AssignPackInputBody"];
type RequestExemptionInputBody =
  components["schemas"]["RequestExemptionInputBody"];
type DecideExemptionInputBody =
  components["schemas"]["DecideExemptionInputBody"];
type EvaluateInputBody = components["schemas"]["EvaluateInputBody"];
type GitConfigInputBody = components["schemas"]["GitConfigInputBody"];
type ApprovalConfig = components["schemas"]["ApprovalConfig"];
type ApprovalThreshold = components["schemas"]["ApprovalThreshold"];
type ApproverGroup = components["schemas"]["ApproverGroup"];
type AutoApproveRule = components["schemas"]["AutoApproveRule"];
type UpdateConfigInputBody = components["schemas"]["UpdateConfigInputBody"];

// Handlers mirror the real inari-server REST surface: tenant slug in the
// path (/api/v1/tenants/{org}/...) and wrapped response envelopes
// ({cluster}, {clusters}, {items}, {instances}, {deploy}, ...).
const BASE = "*/api/v1/tenants/:org";
const mockDeploymentPlans = new Map<string, components["schemas"]["Plan"]>();

function mockPlan(org: string, body: components["schemas"]["PlanRequest"]): components["schemas"]["Plan"] {
  const source = body.source ?? { kind: "catalog" };
  const now = "2026-11-15T21:42:00Z";
  return {
    id: `dp-${body.idempotencyKey || "preflight"}`, orgId: org, orgSlug: org, operation: body.operation,
    source, deployment: body.deployment,
    app: { itemId: source.itemId, version: source.version || "1.4.0", digest: source.digest || "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" },
    observability: { mode: "none" }, planFingerprint: body.planFingerprint || "sha256:plan", state: "preflight",
    gate: { companionRendering: false, deployedVerification: false, reason: "sibling_8f8c472a_phase_3_unconfirmed" },
    createdAt: now, updatedAt: now,
  };
}

function mockPreflight(org: string, body: components["schemas"]["PlanRequest"]): components["schemas"]["Preflight"] {
  const item = body.source?.itemId ? findCatalogItem(body.source.itemId) : undefined;
  const version = item?.versions?.find((candidate) => candidate.version === body.source?.version) ?? item?.versions?.[0];
  return {
    plan: mockPlan(org, body), schema: version?.schema ?? {}, uiHints: version?.uiHints, compatiblePacks: [], monitoringTargets: [], providers: [],
    deploymentTargets: listForTenant(org).map((cluster) => ({
      id: `rt-${cluster.id}`, orgId: org, name: cluster.name, resourceRef: { kind: "cluster", id: cluster.id }, capabilities: ["deployment.cluster"],
      config: {}, enabled: true, isDefault: false, revision: 1, binding: {}, readiness: { state: "ready" }, createdAt: cluster.createdAt, updatedAt: cluster.createdAt,
    })),
  };
}

async function adoptAddonResponse(org: string, clusterId: string, catalogItem: string, request: Request) {
  const body = (await request.json()) as AdoptAddonBody;
  if (
    body.deployMode !== undefined &&
    body.deployMode !== "application" &&
    body.deployMode !== "applicationset"
  ) {
    return humaError(422, "validation failed (deployMode must be application|applicationset)");
  }
  if (body.deployMode === "applicationset") {
    const selector = body.clusterSelector ?? {};
    const matches = listForTenant(org).filter(
      (c) =>
        (c.status === "connected" || c.status === "degraded") &&
        Object.entries(selector).every(([k, v]) => c.labels[k] === v),
    );
    if (matches.length === 0) {
      return humaError(422, "cluster selector matches no active clusters");
    }
  }
  const repo =
    findGitRepo(org, body.repoId ?? "") ??
    gitReposFor(org).find((r) => r.isDefault) ??
    null;
  if (!repo) return humaError(409, "no git repo configured for the org");
  const row = adoptAddonMock(
    org,
    clusterId,
    catalogItem,
    body,
    repo.id,
    repo.commitPolicy === "pull_request",
  );
  if (row === "not_found") return humaError(404, "addon not found on this cluster");
  if (row === "already_managed") return humaError(409, "addon is already managed");
  return HttpResponse.json({
    addon: row,
    commitSha: row.commitSha,
    prUrl: row.prUrl,
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */

function toServerCluster(c: ClusterSummary | ClusterDetail) {
  return {
    id: c.id,
    orgId: c.tenant,
    name: c.name,
    kubernetesVersion: c.k8sVersion,
    labels: c.labels,
    state:
      c.status === "connected"
        ? "active"
        : c.status === "pending"
          ? "pending_registration"
          : c.status,
    lastSeenAt: c.lastSeenAt,
    createdAt: c.createdAt,
  };
}

// ---- M3: cloud accounts (huma CloudAccount wire shape) ----

// Orgs the mock caller belongs to; PATCH /tenants/:org (M6.W2) mutates these
// via the m6 mock state so the profile page round-trips.
function seededOrganizations() {
  return listOrgsMock();
}

function toServerCloudAccount(a: CloudAccount) {
  return {
    id: a.id,
    orgId: a.tenant,
    provider: a.provider,
    accountId: a.accountId,
    roleArn: a.roleArn,
    externalId: a.externalId,
    state: a.status,
    validationError: a.statusMessage ?? undefined,
    validatedAt: a.lastValidatedAt ?? undefined,
    issuerUrl: "https://oidc.eks.eu-west-1.amazonaws.com/id/PLATFORMCLUSTER",
    runContext: "tenant",
    createdBy: "me@inari.dev",
    createdAt: a.createdAt,
  };
}

// ---- M3: approvals (huma ApprovalRequest wire shape) ----

function toServerApproval(a: ApprovalRequest) {
  return {
    id: a.id,
    orgId: a.tenant,
    action: a.kind,
    name: a.title,
    requester: a.requestedBy,
    createdAt: a.requestedAt,
    state: a.status,
    approver: a.decidedBy ?? undefined,
    decidedAt: a.decidedAt ?? undefined,
    reason: a.decisionReason ?? undefined,
    clusterId: "",
    itemId: "",
    version: "",
    spec: {},
  };
}

// ---- M3: tenant zones (huma TenantZone wire shape) ----

function toServerZone(z: TenantZone) {
  return {
    id: z.id,
    orgId: z.tenant,
    ownerOrgId: z.tenant,
    displayName: z.name,
    slug: z.slug,
    ouId: z.orgUnit,
    region: z.region,
    tier: z.tier,
    state: z.status,
    cloudAccountId: z.cloudAccountId ?? undefined,
    clusterId: z.clusterId ?? undefined,
    managementAccountId: "ma-platform-prod",
    createdBy: "me@inari.dev",
    createdAt: z.createdAt,
    updatedAt: z.updatedAt,
  };
}

// GetZoneOutputBody carries the provisioning steps as a TenantZoneStep map
// alongside the zone (the zone summary itself embeds no steps).
function toServerZoneSteps(z: TenantZone) {
  return Object.fromEntries(
    z.steps.map((s) => [
      s.name,
      {
        zoneId: z.id,
        step: s.name,
        status: s.status,
        attempts: s.attempts,
        detail: s.detail ?? undefined,
        externalRef: s.externalRef ?? undefined,
        updatedAt: s.updatedAt,
      },
    ]),
  );
}

// ---- M4: fleet (huma ClusterSet/Rollout/RolloutTarget/DriftEvent/AgentChannel shapes) ----

// Fleet fixtures in m4.ts already speak the huma wire shapes, so handlers
// wrap them in the response envelopes without further mapping.

function toServerItem(i: any) {
  // Catalog fixtures already speak the huma ItemView wire shape.
  return i;
}

function toServerInstance(r: any) {
  // Instance fixtures already speak the huma InstanceView wire shape.
  return r;
}

function toServerDeployResult(d: Deploy) {
  // DeployResult is a Go-style struct in the huma spec: PascalCase fields.
  return {
    InstanceID: d.instanceId ?? d.id,
    Version: d.version,
    Status: d.phase === "pending" ? "pending_approval" : "deploying",
    CommitSHA: "",
    PRURL: d.prUrl ?? "",
    ApprovalID: "",
  };
}

function verificationPolicyMock() {
  return {
    policyRevision: 1, enabled: true,
    binding: { appItemId: "hiroba/example", appVersion: "1.0.0", appArtifactDigest: "sha256:app", specDigest: "sha256:spec", suiteGrantId: "vsg-1", suiteDigest: "sha256:suite", profile: "stage", parameterContract: "inari.smoke.params.v1" },
    triggers: { onRevisionChange: { enabled: true }, onSync: { enabled: false }, manual: { enabled: true }, cron: { enabled: false } },
    timeout: "10m", concurrency: { maxActive: 1, maxPending: 1, queuedRevisionPolicy: "latestOnly" },
    retention: { workflowTTLSeconds: 3600, successfulHistory: 3, failedHistory: 3, resultDays: 30 },
    addonAbsent: "block", failureAction: "pausePromotion",
  };
}

function humaError(status: number, detail: string) {
  return HttpResponse.json({ title: "Error", status, detail }, { status });
}

function mockRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mockOnlyKeys(record: Record<string, unknown>, allowed: string[]): boolean {
  return Object.keys(record).every((key) => allowed.includes(key));
}

function mockPathParam(value: string | readonly string[] | undefined): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function mockApprovalPolicy(value: unknown): boolean {
  return value === "auto" || value === "peer" || value === "platform-admin";
}

function mockApprovalTTL(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^(?:\d+(?:\.\d+)?(?:ns|us|µs|μs|ms|s|m|h))+$/.test(value) &&
    /[1-9]/.test(value)
  );
}

function mockApprovalThreshold(value: unknown): value is ApprovalThreshold {
  if (!mockRecord(value) || !mockOnlyKeys(value, ["kind", "gt", "policy"])) return false;
  return (
    typeof value.kind === "string" &&
    value.kind.length > 0 &&
    typeof value.gt === "number" &&
    Number.isFinite(value.gt) &&
    value.gt >= 0 &&
    mockApprovalPolicy(value.policy)
  );
}

function mockApproverGroup(value: unknown): value is ApproverGroup {
  if (!mockRecord(value) || !mockOnlyKeys(value, ["name", "subjects"])) return false;
  return (
    typeof value.name === "string" &&
    value.name.length > 0 &&
    Array.isArray(value.subjects) &&
    value.subjects.length > 0 &&
    value.subjects.every((subject) => typeof subject === "string")
  );
}

function mockAutoApproveRule(value: unknown): value is AutoApproveRule {
  if (!mockRecord(value) || !mockOnlyKeys(value, ["kind", "itemIds"])) return false;
  return (
    typeof value.kind === "string" &&
    value.kind.length > 0 &&
    Array.isArray(value.itemIds) &&
    value.itemIds.length > 0 &&
    value.itemIds.every((itemId) => typeof itemId === "string")
  );
}

function mockOptionalList<T>(
  value: unknown,
  guard: (candidate: unknown) => candidate is T,
): boolean {
  return value === undefined || value === null || (Array.isArray(value) && value.every(guard));
}

function mockApprovalConfig(value: unknown): value is ApprovalConfig {
  if (
    !mockRecord(value) ||
    !mockOnlyKeys(value, ["defaultPolicy", "approvalTtl", "iamFourEyes", "thresholds", "approverGroups", "autoApprove"])
  ) {
    return false;
  }
  return (
    mockApprovalPolicy(value.defaultPolicy) &&
    mockApprovalTTL(value.approvalTtl) &&
    (value.iamFourEyes === undefined || typeof value.iamFourEyes === "boolean") &&
    mockOptionalList(value.thresholds, mockApprovalThreshold) &&
    mockOptionalList(value.approverGroups, mockApproverGroup) &&
    mockOptionalList(value.autoApprove, mockAutoApproveRule)
  );
}

function mockUpdateConfigInput(value: unknown): value is UpdateConfigInputBody {
  return (
    mockRecord(value) &&
    mockOnlyKeys(value, ["config"]) &&
    mockApprovalConfig(value.config)
  );
}

const riceRecords = new Map<string, RiceMockRecord>();
const riceOrganizationIds = new Map<string, string>([["acme", riceProposal().orgId!]]);

function riceOrganizationId(tenant: string): string {
  const existing = riceOrganizationIds.get(tenant);
  if (existing) return existing;
  const id = crypto.randomUUID();
  riceOrganizationIds.set(tenant, id);
  return id;
}

function riceRecordKey(platform: boolean, tenant: string, id: string): string {
  return platform ? `instance:${id}` : `organization:${tenant}:${id}`;
}

function seedRiceMocks(): void {
  riceRecords.clear();
  const organization = seedRiceRecord(riceProposal());
  riceRecords.set(riceRecordKey(false, "acme", organization.proposal.id), organization);
  const instance = seedRiceRecord(riceProposal({ platform: true }));
  riceRecords.set(riceRecordKey(true, "", instance.proposal.id), instance);
}
seedRiceMocks();

function findRiceRecord(platform: boolean, tenant: string, id: string): RiceMockRecord | undefined {
  if (!platform) return riceRecords.get(riceRecordKey(false, tenant, id));
  return [...riceRecords.values()].find((record) => record.proposal.id === id);
}

function mockReach(
  ownerScope: string,
  orgId: string | undefined,
  population: string,
  window: string,
): components["schemas"]["ReachSnapshot"] {
  const hours = window === "30d" ? 720 : window === "7d" ? 168 : 24;
  const endDate = new Date(Math.floor(Date.now() / 300_000) * 300_000);
  const snapshot = reachSnapshot(population, window);
  return {
    ...snapshot,
    ownerScope,
    orgId,
    windowStart: new Date(endDate.getTime() - hours * 3_600_000).toISOString(),
    windowEnd: endDate.toISOString(),
    aggregateAsOf: endDate.toISOString(),
    evaluatedAt: new Date().toISOString(),
    sourceQueryVersion: `reach.${ownerScope === "instance" ? "instance" : "org"}.${population}.v1`,
  };
}

function riceMutation(
  record: RiceMockRecord | undefined,
  expectedRevision: number,
  changeKind: string,
  mutate: (head: RiceRevisionFixture) => void,
): Response {
  if (!record) return humaError(404, "RICE proposal not found");
  if (record.proposal.status === "finalized") {
    return humaError(409, "finalized RICE proposals are immutable");
  }
  if (record.proposal.currentRevision !== expectedRevision) {
    return humaError(409, `rice: revision conflict; current revision is ${record.proposal.currentRevision}`);
  }
  return HttpResponse.json(appendRiceRevision(record, changeKind, mutate));
}

function riceHandlersFor(platform: boolean) {
  const collection = platform ? "*/api/v1/platform/rice-proposals" : `${BASE}/rice-proposals`;
  const readRecord = (params: Record<string, string | readonly string[] | undefined>) =>
    findRiceRecord(platform, params.org as string, params.id as string);
  return [
    http.get(collection, ({ params, request }) => {
      const url = new URL(request.url);
      const status = url.searchParams.get("status");
      const organization = url.searchParams.get("org") ?? "";
      const cursor = url.searchParams.get("cursor") ?? "";
      const limit = Number(url.searchParams.get("limit") ?? "25");
      const tenant = params.org as string;
      let records = [...riceRecords.entries()]
        .filter(([key]) => platform || key.startsWith(`organization:${tenant}:`))
        .map(([, record]) => record.proposal)
        .filter((proposal) => !status || proposal.status === status)
        .filter((proposal) => !organization || proposal.orgId === organization)
        .sort((a, b) => a.id.localeCompare(b.id));
      if (cursor) {
        const index = records.findIndex((proposal) => proposal.id === cursor);
        if (index < 0) return humaError(400, "invalid proposal list query");
        records = records.slice(index + 1);
      }
      const page = records.slice(0, limit);
      const nextCursor = records.length > page.length ? page.at(-1)?.id : undefined;
      return HttpResponse.json({ items: page, nextCursor });
    }),
    http.post(collection, async ({ params, request }) => {
      const body = await request.json() as components["schemas"]["CreateProposalBody"];
      if (!body.title?.trim() || !body.population || !body.window) {
        return humaError(400, "invalid proposal metadata");
      }
      const tenant = params.org as string;
      const ownerScope = platform ? "instance" : "organization";
      const orgId = platform ? undefined : riceOrganizationId(tenant);
      const now = new Date().toISOString();
      const head: RiceRevisionFixture = {
        revision: 1,
        title: body.title,
        description: body.description ?? "",
        status: "draft",
        reach: mockReach(ownerScope, orgId, body.population, body.window),
        changeKind: "proposal_created",
        createdAt: now,
      };
      const proposal: RiceProposalFixture = {
        id: crypto.randomUUID(),
        ownerScope,
        orgId,
        title: head.title,
        description: head.description,
        status: "draft",
        currentRevision: 1,
        createdAt: now,
        updatedAt: now,
        head,
      };
      const record: RiceMockRecord = { proposal, revisions: [head] };
      riceRecords.set(riceRecordKey(platform, tenant, proposal.id), record);
      return HttpResponse.json(proposal, { status: 201 });
    }),
    http.get(`${collection}/:id/revisions`, ({ params, request }) => {
      const record = readRecord(params);
      if (!record) return humaError(404, "RICE proposal not found");
      const url = new URL(request.url);
      const after = Number(url.searchParams.get("after") ?? "0");
      const limit = Number(url.searchParams.get("limit") ?? "50");
      const matching = record.revisions.filter((revision) => revision.revision > after);
      const page = matching.slice(0, limit);
      const nextCursor = matching.length > page.length ? String(page.at(-1)?.revision) : undefined;
      return HttpResponse.json({ items: page, nextCursor });
    }),
    http.get(`${collection}/:id`, ({ params }) => {
      const record = readRecord(params);
      return record ? HttpResponse.json(record.proposal) : humaError(404, "RICE proposal not found");
    }),
    http.patch(`${collection}/:id`, async ({ params, request }) => {
      const body = await request.json() as components["schemas"]["PatchBody"];
      return riceMutation(readRecord(params), body.expectedRevision, "draft_updated", (head) => {
        head.title = body.title;
        head.description = body.description;
      });
    }),
    http.put(`${collection}/:id/reach`, async ({ params, request }) => {
      const body = await request.json() as components["schemas"]["ReachBody"];
      return riceMutation(readRecord(params), body.expectedRevision, "reach_refreshed", (head) => {
        head.reach = mockReach(
          readRecord(params)!.proposal.ownerScope,
          readRecord(params)!.proposal.orgId,
          body.population,
          body.window,
        );
      });
    }),
    http.put(`${collection}/:id/scores`, async ({ params, request }) => {
      const body = await request.json() as components["schemas"]["ScoresBody"];
      if (
        ![0.25, 0.5, 1, 2, 3].includes(body.impact) ||
        !Number.isInteger(body.confidence) || body.confidence < 0 || body.confidence > 100 ||
        !Number.isFinite(body.effort) || body.effort < 0.01 || body.effort > 1000
      ) {
        return humaError(400, "invalid RICE scores");
      }
      return riceMutation(readRecord(params), body.expectedRevision, "scores_updated", (head) => {
        head.impact = body.impact;
        head.confidence = body.confidence;
        head.effort = body.effort;
        head.score = head.reach
          ? Number((head.reach.value * body.impact * (body.confidence / 100) / body.effort).toFixed(6))
          : undefined;
      });
    }),
    http.post(`${collection}/:id/finalize`, async ({ params, request }) => {
      const body = await request.json() as components["schemas"]["FinalizeBody"];
      const record = readRecord(params);
      if (record && (
        !record.proposal.head.reach || record.proposal.head.impact === undefined ||
        record.proposal.head.confidence === undefined || record.proposal.head.effort === undefined
      )) {
        return humaError(422, "Reach and all manual scores are required");
      }
      return riceMutation(record, body.expectedRevision, "finalized", (head) => {
        head.status = "finalized";
      });
    }),
  ];
}

function adoptionHandlers() {
  return [
    http.get(`${BASE}/adoption`, ({ request }) => {
      const view = freshAdoption();
      view.meta.window = new URL(request.url).searchParams.get("window") ?? "24h";
      view.meta.ruleVersion = "adoption-rules-v1";
      return HttpResponse.json(view);
    }),
    http.get(`${BASE}/adoption/dora`, ({ request }) =>
      HttpResponse.json(unknownDora(new URL(request.url).searchParams.get("month") ?? "2026-12"))),
    http.post(`${BASE}/adoption/activity-events/login`, async ({ request }) => {
      const body = await request.json() as Record<string, unknown>;
      if (
        body.version !== "v1" || typeof body.eventId !== "string" ||
        Object.keys(body).some((key) => key !== "version" && key !== "eventId")
      ) {
        return humaError(400, "invalid login event");
      }
      return HttpResponse.json({ replayed: false });
    }),
    http.get("*/api/v1/platform/adoption", ({ request }) => {
      const view = instanceAdoption();
      view.meta.window = new URL(request.url).searchParams.get("window") ?? "24h";
      return HttpResponse.json(view);
    }),
    http.get("*/api/v1/platform/adoption/dora", ({ request }) =>
      HttpResponse.json(unknownDora(new URL(request.url).searchParams.get("month") ?? "2026-12"))),
    http.get("*/api/v1/platform/adoption/organizations", ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor");
      const acme = organizationAdoption("018f2b6e-42f4-8abc-9def-1234567890ab", "acme", "Acme", 4);
      const globex = organizationAdoption("118f2b6e-42f4-8abc-9def-1234567890ab", "globex", "Globex", 5);
      return HttpResponse.json(cursor === acme.organization.id
        ? { items: [globex] }
        : { items: [acme], nextCursor: acme.organization.id });
    }),
  ];
}

const MOCK_PERMISSIONS_KEY = "inari-ui:mock-permissions";

function mockPermissionsResponse(): Record<string, unknown> {
  if (typeof window !== "undefined") {
    try {
      const override = window.localStorage.getItem(MOCK_PERMISSIONS_KEY);
      if (override) return JSON.parse(override) as Record<string, unknown>;
    } catch {
      // Fall back to the seeded admin persona for malformed mock-only state.
    }
  }
  return {
    canCreateOrganizations: true,
    roles: { acme: ["admin"], globex: ["admin"] },
    tenants: tenantCapabilitiesProjection(),
  };
}

export const handlers = [
  // ---- global permissions (OpenFGA projection, M1.W2) ----
  // M1.W1 Phase A adds the per-tenant capability projection (`tenants`).
  http.get("*/api/v1/me/permissions", () =>
    HttpResponse.json(mockPermissionsResponse()),
  ),

  ...adoptionHandlers(),
  ...riceHandlersFor(false),
  ...riceHandlersFor(true),

  // ---- platform admins (M1.W1 RBAC Phase A; proposed routes) ----
  http.get("*/api/v1/platform/admins", () =>
    HttpResponse.json({ admins: platformAdminsList() }),
  ),

  http.put("*/api/v1/platform/admins/:subject", ({ params }) => {
    const subject = params.subject as string;
    if (!subject) return humaError(422, "validation failed (subject is required)");
    grantPlatformAdminMock(subject);
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete("*/api/v1/platform/admins/:subject", ({ params }) => {
    if (!revokePlatformAdminMock(params.subject as string)) {
      return humaError(404, "platform admin not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- tenants (platform-scoped, not under /tenants/:org) ----
  http.get("*/api/v1/tenants", () =>
    HttpResponse.json({ tenants: seededOrganizations() }),
  ),

  // ---- platform feature flags (kill-switch v2, ADR-0016) ----
  http.get("*/api/v1/platform/feature-flags", () =>
    HttpResponse.json({ flags: platformFlagsList() }),
  ),

  http.put("*/api/v1/platform/feature-flags/:key", async ({ params, request }) => {
    const body = (await request.json()) as { value?: boolean };
    if (typeof body.value !== "boolean") return humaError(422, "validation failed (value)");
    if (!setPlatformFlagMock(params.key as string, body.value)) {
      return humaError(404, "unknown feature flag");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete("*/api/v1/platform/feature-flags/:key", ({ params }) => {
    if (!clearPlatformFlagMock(params.key as string)) {
      return humaError(404, "unknown feature flag");
    }
    return new HttpResponse(null, { status: 204 });
  }),
  http.post("*/api/v1/tenants", async ({ request }) => {
    const body = (await request.json()) as {
      slug?: string;
      displayName?: string;
    };
    if (!body.slug || !body.displayName) {
      return humaError(
        422,
        "validation failed (expected required property displayName to be present)",
      );
    }
    if (body.slug === "taken") {
      return humaError(409, `tenant slug "${body.slug}" already exists`);
    }
    return HttpResponse.json(
      {
        organization: {
          id: `t-${body.slug}`,
          slug: body.slug,
          displayName: body.displayName,
          keycloakOrgId: `kc-${body.slug}`,
          createdAt: new Date().toISOString(),
        },
        teams: [],
      },
      { status: 201 },
    );
  }),

  // ---- catalog ----
  http.get(`${BASE}/catalog`, ({ request }) => {
    const url = new URL(request.url);
    const { items, nextOffset } = listCatalogItemsFiltered({
      q: url.searchParams.get("q"),
      source: url.searchParams.get("source"),
      sourceId: url.searchParams.get("sourceId"),
      trustTier: url.searchParams.get("trustTier"),
      category: url.searchParams.get("category"),
      sort: url.searchParams.get("sort"),
      limit: Number(url.searchParams.get("limit") ?? "0"),
      offset: Number(url.searchParams.get("offset") ?? "0"),
    });
    return HttpResponse.json({ items: items.map(toServerItem), nextOffset });
  }),

  http.get(`${BASE}/catalog/:item`, ({ params }) => {
    const item = findCatalogItem(params.item as string);
    if (!item) return humaError(404, "catalog item not found");
    return HttpResponse.json({ item: toServerItem(item) });
  }),
  http.get(`${BASE}/catalog/:source/:name`, ({ params }) => {
    const item = findCatalogItem(`${params.source}/${params.name}`);
    if (!item) return humaError(404, "catalog item not found");
    return HttpResponse.json({ item: toServerItem(item) });
  }),

  // ---- normalized deployment plans ----
  http.post(`${BASE}/deployment-plans/preflight`, async ({ params, request }) => {
    const body = (await request.json()) as components["schemas"]["PlanRequest"];
    return HttpResponse.json({ preflight: mockPreflight(params.org as string, body) });
  }),
  http.post(`${BASE}/deployment-plans`, async ({ params, request }) => {
    const body = (await request.json()) as components["schemas"]["PlanRequest"];
    if (!body.idempotencyKey) return humaError(400, "idempotencyKey is required");
    if (body.deployment.name === "policy-denied") {
      return HttpResponse.json({ title: "Error", status: 422, detail: "denied by policy inari.storage/max-size: storage.size 500Gi exceeds tenant quota of 100Gi", remediation: "Reduce spec.storage.size to 100Gi or less, or request a quota increase via Approvals." }, { status: 422 });
    }
    const plan = mockPlan(params.org as string, body);
    plan.state = "submitted";
    plan.appInstanceId = body.instanceId || "app-1";
    if (plan.source.kind === "template") plan.scaffoldRunId = "run-1";
    mockDeploymentPlans.set(plan.id, plan);
    return HttpResponse.json({ plan });
  }),
  http.get(`${BASE}/deployment-plans/:id`, ({ params }) => {
    const plan = mockDeploymentPlans.get(params.id as string);
    if (!plan) return humaError(404, "deployment plan not found");
    return HttpResponse.json({ plan });
  }),
  http.get(`${BASE}/instances/:id/observability`, ({ params }) => {
    const id = params.id as string;
    if (id.startsWith("ri-observability-")) {
      const state = id.slice("ri-observability-".length);
      const ready = state === "ready";
      const appDigest = "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
      const packDigest = "sha256:fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";
      const targetSelection = { folder: "acme-inc/payments-api", datasource: "metrics-central", evaluation: "central" };
      const verification = ready ? {
        apiVersion: "inari.dev/v1alpha1", kind: "VerificationResult", result: "passed", capabilityDigest: "sha256:cap", expiresAt: "2026-11-16T21:42:00Z",
        app: { instanceId: id, planId: "dp-1", revision: "1.4.0", sourceDigest: appDigest },
        companion: { id: "oc-1", generation: 3 },
        pack: { itemId: "hiroba/observability-pack", version: "0.2.0", digest: packDigest },
        target: { id: "rt-mon", clusterId: "cluster-mon", revision: 7 },
        run: { id: "vr-184", attempt: 1, finishedAt: "2026-11-15T21:42:00Z" },
        suite: { digest: "sha256:suite", profile: "default" },
        checks: {
          folder: { name: targetSelection.folder, uid: "folder-1", state: "passed" },
          dashboards: [{ title: "Service overview", uid: "payments-api-overview", slug: "overview", state: "passed" }],
          datasources: [{ logical: "prometheus", name: targetSelection.datasource, type: "prometheus", state: "passed" }],
          access: { team: "payments-api-maintainers", state: "passed" },
          rules: [{ file: "rules/availability.yaml", evaluation: "central", state: "passed" }],
        },
      } : undefined;
      return HttpResponse.json({ observability: { mode: "provision", available: true, companion: {
        id: "oc-1", planId: "dp-1", appInstanceId: id, appRevision: `1.4.0@${appDigest}`, appSourceDigest: appDigest, capabilityDigest: "sha256:cap",
        generation: 3, targetId: "rt-mon", targetRevision: 7, targetClusterId: "cluster-mon", targetSelection,
        pack: { itemId: "hiroba/observability-pack", version: "0.2.0", digest: packDigest, renderContract: "inari.observability-pack/v2" },
        state, links: ready ? [
          { title: "Service overview", uid: "payments-api-overview", url: "https://grafana.team.example/d/payments-api-overview/overview?var-namespace=payments" },
          { title: "Request performance", uid: "payments-api-requests", url: "https://grafana.team.example/d/payments-api-requests/requests?var-namespace=payments" },
        ] : [], verification,
        createdAt: "2026-11-15T21:42:00Z", updatedAt: "2026-11-15T21:42:00Z",
      } } });
    }
    return HttpResponse.json({ observability: { mode: "none", available: false, reason: "This exact app version has no signed observability metadata." } });
  }),

  // ---- deploys ----
  http.post(`${BASE}/deploys`, async ({ request }) => {
    const body = (await request.json()) as CreateDeployRequest;
    if (!body.itemId || !findCatalogItem(body.itemId)) {
      return humaError(400, "unknown catalog item");
    }
    if (body.name && !/^[a-z0-9][a-z0-9-]*$/.test(body.name)) {
      return humaError(400, "name must be lowercase alphanumeric with dashes");
    }
    // Deterministic request-time OPA denial for exercising policy UX (§5.11).
    if (body.name === "policy-denied") {
      return HttpResponse.json(
        {
          title: "Error",
          status: 422,
          detail:
            "denied by policy inari.storage/max-size: storage.size 500Gi exceeds tenant quota of 100Gi",
          remediation:
            "Reduce spec.storage.size to 100Gi or less, or request a quota increase via Approvals.",
        },
        { status: 422 },
      );
    }
    const deploy = createDeployMock("acme", body);
    return HttpResponse.json(
      { deploy: toServerDeployResult(deploy) },
      { status: 201 },
    );
  }),

  // ---- instances (resources) ----
  http.get(`${BASE}/instances/:id/verification`, () => HttpResponse.json({
    gate: { renderAvailable: false, deployedVerification: false, reason: "sibling_8f8c472a_phase_3_unconfirmed" },
    runs: [],
  })),
  http.post(`${BASE}/instances/:id/verification/preview`, async ({ request }) => {
    const policy = await request.json();
    return HttpResponse.json({ policy, gate: { renderAvailable: false, deployedVerification: false, reason: "sibling_8f8c472a_phase_3_unconfirmed" }, sideEffectsPerformed: 0 });
  }),
  http.put(`${BASE}/instances/:id/verification`, async ({ request }) => {
    const policy = await request.json() as Record<string, unknown>;
    return HttpResponse.json({ ...policy, id: "vp-mock", current: true });
  }),
  http.delete(`${BASE}/instances/:id/verification`, async () => HttpResponse.json({ ...verificationPolicyMock(), enabled: false, id: "vp-mock", current: true })),
  http.post(`${BASE}/instances/:id/verification/runs`, async ({ request }) => {
    const body = await request.json() as { dryRun?: boolean };
    if (body.dryRun) return HttpResponse.json({ preview: { policy: verificationPolicyMock(), gate: { renderAvailable: false, deployedVerification: false }, sideEffectsPerformed: 0 } });
    return humaError(409, "external_gate_closed");
  }),
  http.get(`${BASE}/instances/:id/verification/runs`, () => HttpResponse.json({ runs: [] })),
  http.get(`${BASE}/instances/:id/verification/runs/:runId`, ({ params }) => HttpResponse.json({
    runId: params.runId, runKey: "sha256:key", orgId: "org:acme", instanceId: params.id, instanceUid: "uid",
    appRevision: "sha256:revision", appArtifactDigest: "sha256:app", suiteDigest: "sha256:suite", profile: "stage",
    trigger: { kind: "manual", profile: "stage", requestKey: "req" }, triggerFingerprint: "sha256:trigger",
    status: "failed", reasonCode: "workflow_failed", policyRevision: 1, grantRevision: 1, latestAttempt: 1,
    createdAt: "2026-11-21T01:00:00Z", updatedAt: "2026-11-21T01:00:00Z",
  })),

  http.get(`${BASE}/instances`, ({ params }) => {
    return HttpResponse.json({
      instances: listResourcesForTenant(params.org as string).map(
        toServerInstance,
      ),
    });
  }),

  http.get(`${BASE}/instances/:id`, ({ params }) => {
    if ((params.id as string).startsWith("ri-observability-")) {
      const base = findResource("ri-orders-db");
      if (base) return HttpResponse.json({ instance: toServerInstance({ ...base, id: params.id as string }) });
    }
    // Deploy progression drives instance health (the wizard polls this).
    const deploy = pollDeployMock(params.id as string);
    if (deploy) {
      return HttpResponse.json({ instance: instanceViewForDeploy(deploy) });
    }
    const resource = findResource(params.id as string);
    if (!resource) return humaError(404, "instance not found");
    return HttpResponse.json({ instance: toServerInstance(resource) });
  }),

  http.get(`${BASE}/instances/:id/diff`, ({ params, request }) => {
    const url = new URL(request.url);
    const diff = upgradeDiffFor(
      params.id as string,
      url.searchParams.get("to") ?? "",
    );
    if (!diff) return humaError(404, "instance not found");
    return HttpResponse.json({
      diff: {
        instanceId: params.id,
        itemId: "",
        currentVersion: diff.from,
        targetVersion: diff.to,
        currentManifest: diff.currentManifest,
        targetManifest: diff.upgradedManifest,
      },
    });
  }),

  http.post(`${BASE}/instances/:id/upgrade`, async ({ params, request }) => {
    const body = (await request.json()) as { toVersion?: string };
    const deploy = upgradeResourceMock(
      params.id as string,
      body.toVersion ?? "",
    );
    if (!deploy) return humaError(404, "instance not found");
    return HttpResponse.json(
      { deploy: toServerDeployResult(deploy) },
      { status: 201 },
    );
  }),

  http.patch(`${BASE}/instances/:id`, async ({ params, request }) => {
    const body = (await request.json()) as { spec?: Record<string, unknown> };
    if (!body.spec || typeof body.spec !== "object") {
      return humaError(422, "spec is required");
    }
    const deploy = updateResourceSpecMock(params.id as string, body.spec);
    if (!deploy) return humaError(404, "instance not found");
    return HttpResponse.json({ deploy: toServerDeployResult(deploy) });
  }),

  http.post(`${BASE}/instances/:id/rollback`, async ({ params, request }) => {
    const body = (await request.json()) as { toVersion?: string };
    const resource = findResource(params.id as string);
    if (!resource) return humaError(404, "instance not found");
    if (resource.version === body.toVersion) {
      return humaError(409, "target version is the current version");
    }
    const deploy = rollbackResourceMock(params.id as string, body.toVersion ?? "");
    if (!deploy) return humaError(404, "catalog item version not found");
    return HttpResponse.json({ deploy: toServerDeployResult(deploy) });
  }),

  http.delete(`${BASE}/instances/:id`, ({ params }) => {
    const deploy = deleteResourceMock(params.id as string);
    if (!deploy) return humaError(404, "instance not found");
    return HttpResponse.json({ deploy: toServerDeployResult(deploy) });
  }),

  // ---- clusters ----
  http.get(`${BASE}/clusters`, ({ params }) => {
    return HttpResponse.json({
      clusters: listForTenant(params.org as string).map(toServerCluster),
    });
  }),

  http.post(`${BASE}/clusters`, async ({ params, request }) => {
    const body = (await request.json()) as CreateClusterRequest &
      Record<string, unknown>;
    // Mirror the cluster-registry huma schema: strict properties.
    const extra = Object.keys(body).filter(
      (k) => k !== "name" && k !== "labels",
    );
    if (extra.length > 0) {
      return humaError(
        422,
        `validation failed (unexpected property ${extra[0]})`,
      );
    }
    if (!body.name || !/^[a-z0-9][a-z0-9-]*$/.test(body.name)) {
      return humaError(400, "name must be lowercase alphanumeric with dashes");
    }
    const created = registerCluster(params.org as string, body);
    return HttpResponse.json(
      { cluster: toServerCluster(created.cluster) },
      { status: 201 },
    );
  }),

  http.post(`${BASE}/clusters/:id/tokens`, ({ params }) => {
    const cluster = findCluster(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    const record = recordRegistrationTokenMock(cluster.id);
    return HttpResponse.json({
      token: `inari-reg-${cluster.name}-token`,
      expiresAt: record.expiresAt,
      record,
    });
  }),

  http.get(`${BASE}/clusters/:id/tokens`, ({ params }) => {
    const cluster = findCluster(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    return HttpResponse.json({ tokens: registrationTokensFor(cluster.id) });
  }),

  http.delete(`${BASE}/clusters/:id/tokens/:tokenId`, ({ params }) => {
    const cluster = findCluster(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    if (!revokeRegistrationTokenMock(cluster.id, params.tokenId as string)) {
      return humaError(404, "token not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${BASE}/clusters/:id`, ({ params }) => {
    const cluster = findCluster(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    return HttpResponse.json({ cluster: toServerCluster(cluster) });
  }),

  // Only pending registrations can be cancelled; anything else is a conflict.
  http.delete(`${BASE}/clusters/:id`, ({ params }) => {
    const cluster = findCluster(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    if (cluster.status !== "pending") {
      return humaError(409, "only pending registrations can be cancelled");
    }
    removeCluster(cluster.id);
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- cluster lifecycle (approve / cordon / uncordon / decommission / revoke) ----
  http.post(`${BASE}/clusters/:id/approve`, ({ params }) => {
    const cluster = approveClusterMock(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    return HttpResponse.json({ cluster: toServerCluster(cluster) });
  }),

  http.post(`${BASE}/clusters/:id/rebind-baseline`, async ({ params, request }) => {
    const cluster = findCluster(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    const body = (await request.json()) as { repoId?: string };
    if (!body.repoId) return humaError(422, "validation failed (repoId)");
    const repo = findGitRepo(params.org as string, body.repoId);
    if (!repo) return humaError(404, "git repo not found");
    return HttpResponse.json({ cluster: toServerCluster(cluster) });
  }),

  http.post(`${BASE}/clusters/:id/cordon`, ({ params }) => {
    const cluster = cordonClusterMock(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    return HttpResponse.json({ cluster: toServerCluster(cluster) });
  }),

  http.post(`${BASE}/clusters/:id/uncordon`, ({ params }) => {
    const cluster = uncordonClusterMock(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    return HttpResponse.json({ cluster: toServerCluster(cluster) });
  }),

  http.post(`${BASE}/clusters/:id/decommission`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json().catch(() => ({}))) as { force?: boolean };
    if (isDecommissionBlocked(id) && !body.force) {
      return humaError(
        409,
        "cluster has shared (non-Inari-managed) resources; retry with force to drain anyway",
      );
    }
    const result = decommissionClusterMock(id);
    if (!result) return humaError(404, "cluster not found");
    return HttpResponse.json({
      cluster: toServerCluster(result.cluster),
      drainedInstanceIds: result.drained,
    });
  }),

  http.post(`${BASE}/clusters/:id/revoke`, ({ params }) => {
    const cluster = revokeClusterMock(params.id as string);
    if (!cluster) return humaError(404, "cluster not found");
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- cluster feature flags (kill-switch v2, ADR-0016) ----
  http.get(`${BASE}/clusters/:id/feature-flags`, ({ params }) => {
    const flags = clusterFlagsList(params.id as string);
    if (!flags) return humaError(404, "cluster not found");
    return HttpResponse.json({ flags });
  }),

  http.put(`${BASE}/clusters/:id/feature-flags/:key`, async ({ params, request }) => {
    if (!findCluster(params.id as string)) return humaError(404, "cluster not found");
    const body = (await request.json()) as { value?: boolean };
    if (typeof body.value !== "boolean") return humaError(422, "validation failed (value)");
    if (!setClusterFlagMock(params.id as string, params.key as string, body.value)) {
      return humaError(404, "unknown feature flag");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete(`${BASE}/clusters/:id/feature-flags/:key`, ({ params }) => {
    if (!findCluster(params.id as string)) return humaError(404, "cluster not found");
    if (!clearClusterFlagMock(params.id as string, params.key as string)) {
      return humaError(404, "unknown feature flag");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${BASE}/clusters/:id/access-info`, ({ params }) => {
    const info = accessInfoFor(params.id as string);
    if (!info) return humaError(404, "cluster not found");
    return HttpResponse.json({ accessInfo: info });
  }),

  http.get(`${BASE}/clusters/:id/kubeconfig`, ({ params, request }) => {
    if (!findCluster(params.id as string)) return humaError(404, "cluster not found");
    const mode = new URL(request.url).searchParams.get("mode") ?? "gateway";
    return new HttpResponse(`# ${mode} kubeconfig for ${params.id}\napiVersion: v1\n`, {
      headers: {
        "Content-Type": "application/yaml",
        "Content-Disposition": `attachment; filename="kubeconfig-${params.id}.yaml"`,
      },
    });
  }),

  http.get(`${BASE}/clusters/:id/capabilities`, ({ params }) => {
    const caps = capabilitiesFor(params.id as string);
    if (!caps) return humaError(404, "cluster not found");
    return HttpResponse.json({
      capabilities: caps.map((c) => ({
        id: c.id,
        kind: c.kind,
        name: c.name,
        group: c.group,
        version: c.version,
        managementMode: c.managementMode,
        lastSeenAt: c.updatedAt,
      })),
    });
  }),

  // ---- cloud accounts (M3) ----
  http.get(`${BASE}/cloud-accounts`, ({ params }) => {
    return HttpResponse.json({
      accounts: listAccounts(params.org as string).map(toServerCloudAccount),
    });
  }),

  http.get(`${BASE}/cloud-accounts/:id`, ({ params }) => {
    const account = findAccount(params.id as string);
    if (!account) return humaError(404, "cloud account not found");
    return HttpResponse.json({ account: toServerCloudAccount(account) });
  }),

  http.post(`${BASE}/cloud-accounts`, async ({ params, request }) => {
    const body = (await request.json()) as {
      accountId?: string;
      roleArn?: string;
      externalId?: string;
      issuerUrl?: string;
      provider?: string;
      runContext?: string;
    };
    if (!body.accountId || !/^\d{12}$/.test(body.accountId)) {
      return humaError(400, "accountId must be a 12-digit AWS account ID");
    }
    if (!body.roleArn || !/^arn:aws:iam::\d{12}:role\/.+/.test(body.roleArn)) {
      return humaError(
        400,
        "roleArn must be an arn:aws:iam::<acct>:role/<name> ARN",
      );
    }
    const account = createAccount(params.org as string, {
      accountId: body.accountId,
      roleArn: body.roleArn,
      externalId: body.externalId,
    });
    return HttpResponse.json({ account: toServerCloudAccount(account) });
  }),

  http.get(
    `${BASE}/cloud-accounts/:id/providerconfig`,
    ({ params, request }) => {
      const account = findAccount(params.id as string);
      if (!account) return humaError(404, "cloud account not found");
      const url = new URL(request.url);
      const clusterId = url.searchParams.get("clusterId");
      if (!clusterId)
        return humaError(400, "clusterId query parameter is required");
      // The huma endpoint renders the manifest as a plain-text body.
      return HttpResponse.json(providerConfigManifestFor(account, clusterId));
    },
  ),

  http.post(`${BASE}/cloud-accounts/:id/validate`, ({ params }) => {
    const account = validateAccount(params.id as string);
    if (!account) return humaError(404, "cloud account not found");
    return HttpResponse.json({ account: toServerCloudAccount(account) });
  }),


  // ---- approvals inbox aggregate (server v1.6.0, caller-scoped) ----
  http.get("*/api/v1/approvals/inbox", () => {
    // "all" lists pending inbox items across every org fixture.
    const items = listApprovalsFor("all", { state: "pending" }).map(
      toServerApproval,
    );
    return HttpResponse.json({ items });
  }),

  // ---- approvals (M3) ----
  http.get(`${BASE}/approvals`, ({ params, request }) => {
    const url = new URL(request.url);
    // Wire contract: ?state=pending (inbox) / ?requester=me (own requests).
    const requester = url.searchParams.get("requester");
    const state = url.searchParams.get("state");
    return HttpResponse.json({
      approvals: listApprovalsFor(params.org as string, {
        requester,
        state,
      }).map(toServerApproval),
    });
  }),

  http.post(`${BASE}/approvals/:id/decide`, async ({ params, request }) => {
    const body = (await request.json()) as {
      approve?: boolean;
      reason?: string;
    };
    if (typeof body.approve !== "boolean")
      return humaError(400, "approve is required");
    if (!body.reason?.trim())
      return humaError(400, "a decision reason is required");
    const approval = decideApprovalMock(
      params.id as string,
      body.approve ? "approve" : "reject",
      body.reason,
    );
    if (!approval)
      return humaError(409, "approval not found or already decided");
    return HttpResponse.json({ approval: toServerApproval(approval) });
  }),

  // ---- audit (M3) ----
  http.get(`${BASE}/audit-events`, ({ params, request }) => {
    const url = new URL(request.url);
    const page = auditPageFor(params.org as string, {
      actor: url.searchParams.get("actor") ?? undefined,
      action: url.searchParams.get("action") ?? undefined,
      objectType: url.searchParams.get("objectType") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      limit: Number(url.searchParams.get("limit")) || undefined,
      cursor: url.searchParams.get("cursor") ?? undefined,
    });
    return HttpResponse.json(page);
  }),

  http.get(`${BASE}/audit-events/export`, ({ params, request }) => {
    const url = new URL(request.url);
    const org = params.org as string;
    const page = auditPageFor(org, {
      actor: url.searchParams.get("actor") ?? undefined,
      action: url.searchParams.get("action") ?? undefined,
      objectType: url.searchParams.get("objectType") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      limit: Number(url.searchParams.get("limit")) || undefined,
    });
    return new HttpResponse(auditCsv(org, page.events), {
      headers: { "content-type": "text/csv; charset=utf-8" },
    });
  }),

  // ---- platform resources (M3) ----
  http.get(`${BASE}/platform-resources`, ({ params }) => {
    return HttpResponse.json({
      resources: listPlatformResources(params.org as string),
    });
  }),

  // ---- tenant zones (M3) ----
  http.get(`${BASE}/zones`, ({ params }) => {
    return HttpResponse.json({
      zones: listZonesFor(params.org as string).map(toServerZone),
    });
  }),

  http.get(`${BASE}/zones/:id`, ({ params }) => {
    const zone = pollZoneMock(params.id as string);
    if (!zone) return humaError(404, "zone not found");
    return HttpResponse.json({
      zone: toServerZone(zone),
      steps: toServerZoneSteps(zone),
    });
  }),

  http.post(`${BASE}/zones`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<CreateZoneRequestBody>;
    if (
      !body.displayName ||
      !body.slug ||
      !/^[a-z0-9][a-z0-9-]*$/.test(body.slug)
    ) {
      return humaError(
        400,
        "displayName and a lowercase dashed slug are required",
      );
    }
    if (!body.ouId || !body.managementAccountId || !body.region) {
      return humaError(
        400,
        "ouId, managementAccountId, and region are required",
      );
    }
    if (body.tier !== "starter") {
      return humaError(400, "only the starter tier is available at this time");
    }
    const zone = createZoneMock(
      params.org as string,
      body as CreateZoneRequestBody,
    );
    return HttpResponse.json({ zone: toServerZone(zone) }, { status: 201 });
  }),

  http.post(`${BASE}/zones/:id/decommission`, ({ params }) => {
    // Huma contract: no request body; responds {approvalId} while the zone
    // moves to decommission_pending_approval.
    const approval = requestDecommissionMock(params.id as string);
    if (!approval) return humaError(409, "zone not found or not active");
    return HttpResponse.json({ approvalId: approval.id });
  }),

  // ---- extensions (M4) ----
  http.get(`${BASE}/extensions/ui`, () => {
    return HttpResponse.json({ extensions: listUiExtensionMocks() });
  }),

  http.post(`${BASE}/extensions/ui`, async ({ request }) => {
    const body = (await request.json()) as {
      name?: string;
      remoteEntryUrl?: string;
      contracts?: components["schemas"]["Contracts"];
    };
    if (!body.name || !/^[a-z0-9][a-z0-9-]*$/.test(body.name)) {
      return humaError(400, "name must be lowercase alphanumeric with dashes");
    }
    if (
      !body.remoteEntryUrl ||
      !/^(https?:\/\/|\/)/.test(body.remoteEntryUrl)
    ) {
      return humaError(400, "remoteEntryUrl must be a URL or absolute path");
    }
    if (!body.contracts?.ui) {
      return humaError(422, "contract_required: spec.contracts.ui is required");
    }
    if (listUiExtensionMocks().some((e) => e.name === body.name)) {
      return humaError(409, "extension already installed");
    }
    const extension = addUiExtensionMock({
      name: body.name,
      remoteEntryUrl: body.remoteEntryUrl,
      contracts: body.contracts,
    });
    return HttpResponse.json({ extension }, { status: 201 });
  }),

  http.delete(`${BASE}/extensions/ui/:name`, ({ params }) => {
    if (!removeUiExtensionMock(params.name as string)) {
      return humaError(404, "extension not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${BASE}/extensions`, () => {
    return HttpResponse.json({ extensions: listBackendExtensionMocks() });
  }),

  http.post(`${BASE}/extensions/:id/identity/rotate`, ({ params }) => {
    if (!listBackendExtensionMocks().some((e) => e.id === params.id)) {
      return humaError(404, "extension not found");
    }
    return HttpResponse.json({
      credentials: {
        clientId: `ext-${params.id}`,
        secret: "mock-one-time-secret",
      },
    });
  }),

  // ---- extension SSO sessions (W4) ----
  http.post(`${BASE}/extensions/:id/session`, ({ params }) => {
    return HttpResponse.json({
      session: { extensionId: params.id, state: "active", expiresAt: null },
    });
  }),

  http.get(`${BASE}/authz/self/extensions`, () => {
    return HttpResponse.json({ permissions: selfExtensionPermissions });
  }),

  // ---- templates / scaffolds (M4) ----
  http.get(`${BASE}/templates`, () => {
    return HttpResponse.json({ templates: listTemplateMocks() });
  }),

  http.get(`${BASE}/templates/:name`, ({ params }) => {
    const template = findTemplateMock(params.name as string);
    if (!template) return humaError(404, "template not found");
    return HttpResponse.json({ template });
  }),
  http.get(`${BASE}/templates/:source/:name`, ({ params }) => {
    const template = findTemplateMock(`${params.source}/${params.name}`);
    if (!template) return humaError(404, "template not found");
    return HttpResponse.json({ template });
  }),

  http.post(`${BASE}/templates/:name/runs`, async ({ params, request }) => {
    const body = (await request.json()) as {
      displayName?: string;
      values?: Record<string, unknown>;
      version?: string;
    };
    const template = findTemplateMock(params.name as string);
    if (!template) {
      return humaError(404, "unknown template");
    }
    if (body.values === undefined || typeof body.values !== "object") {
      return humaError(422, "values are required");
    }
    if (body.displayName && !/^[a-z0-9][a-z0-9-]*$/.test(body.displayName)) {
      return humaError(422, "displayName must be lowercase alphanumeric with dashes");
    }
    // W6 identity resolution: user-scope templates commit as the runner's
    // connected git account; without one, the tenant fallback policy decides
    // between the audited platform App fallback and a 409 fallback-block.
    const identity: WireRunIdentity = {};
    if (template.scope === "user") {
      const connection = gitConnectionsFor(params.org as string)[0];
      if (connection) {
        identity.commitIdentity = {
          kind: "user",
          provider: connection.provider,
          login: connection.providerLogin,
        };
      } else if (scaffoldMockControl().fallbackPolicy === "block") {
        return humaError(
          409,
          "template requires a personal git connection and the tenant fallback policy blocks the platform App identity",
        );
      } else {
        identity.commitIdentity = { kind: "platform_app" };
        identity.usedFallback = true;
        identity.fallbackPolicy = "platform_app";
      }
    } else {
      identity.commitIdentity = { kind: "platform_app" };
    }
    const run = createScaffoldRunMock(
      params.name as string,
      {
        values: body.values,
        ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
        ...(body.version !== undefined ? { version: body.version } : {}),
      },
      identity,
    );
    return HttpResponse.json({ run }, { status: 200 });
  }),

  http.post(`${BASE}/templates/:source/:name/runs`, async ({ params, request }) => {
    const body = (await request.json()) as {
      displayName?: string;
      values?: Record<string, unknown>;
      version?: string;
    };
    const template = findTemplateMock(`${params.source}/${params.name}`);
    if (!template) {
      return humaError(404, "unknown template");
    }
    if (body.values === undefined || typeof body.values !== "object") {
      return humaError(422, "values are required");
    }
    if (body.displayName && !/^[a-z0-9][a-z0-9-]*$/.test(body.displayName)) {
      return humaError(422, "displayName must be lowercase alphanumeric with dashes");
    }
    const identity: WireRunIdentity = {};
    if (template.scope === "user") {
      const connection = gitConnectionsFor(params.org as string)[0];
      if (connection) {
        identity.commitIdentity = {
          kind: "user",
          provider: connection.provider,
          login: connection.providerLogin,
        };
      } else if (scaffoldMockControl().fallbackPolicy === "block") {
        return humaError(
          409,
          "template requires a personal git connection and the tenant fallback policy blocks the platform App identity",
        );
      } else {
        identity.commitIdentity = { kind: "platform_app" };
        identity.usedFallback = true;
        identity.fallbackPolicy = "platform_app";
      }
    } else {
      identity.commitIdentity = { kind: "platform_app" };
    }
    const run = createScaffoldRunMock(
      `${params.source}/${params.name}`,
      {
        values: body.values,
        ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
        ...(body.version !== undefined ? { version: body.version } : {}),
      },
      identity,
    );
    return HttpResponse.json({ run }, { status: 200 });
  }),

  http.get(`${BASE}/scaffold-runs/:runId`, ({ params }) => {
    const run = pollScaffoldRunMock(params.runId as string);
    if (!run) return humaError(404, "scaffold run not found");
    return HttpResponse.json({ run });
  }),

  http.post(`${BASE}/scaffold-runs/:runId/cancel`, ({ params }) => {
    const run = cancelScaffoldRunMock(params.runId as string);
    if (!run) return humaError(404, "scaffold run not found");
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${BASE}/scaffold-runs/:runId/retry`, ({ params }) => {
    const run = retryScaffoldRunMock(params.runId as string);
    if (!run) return humaError(409, "scaffold run is not failed");
    return HttpResponse.json({ run });
  }),

  // ---- fleet (M4) ----
  http.get(`${BASE}/cluster-sets`, ({ params }) => {
    return HttpResponse.json({
      clusterSets: listClusterSetMocks(params.org as string),
    });
  }),

  http.post(`${BASE}/cluster-sets`, async ({ params, request }) => {
    const body = (await request.json()) as {
      name?: string;
      labelSelector?: Record<string, string>;
    };
    if (!body.name || !/^[a-z0-9][a-z0-9-]*$/.test(body.name)) {
      return humaError(400, "name must be lowercase alphanumeric with dashes");
    }
    const clusterSet = createClusterSetMock(params.org as string, {
      name: body.name,
      labelSelector: body.labelSelector ?? {},
    });
    return HttpResponse.json({ clusterSet }, { status: 201 });
  }),

  http.get(`${BASE}/cluster-sets/:id`, ({ params }) => {
    const clusterSet = getClusterSetMock(params.id as string);
    if (!clusterSet) return humaError(404, "cluster set not found");
    return HttpResponse.json({ clusterSet });
  }),

  http.delete(`${BASE}/cluster-sets/:id`, ({ params }) => {
    if (!deleteClusterSetMock(params.id as string)) {
      return humaError(404, "cluster set not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${BASE}/cluster-sets/:id/members`, ({ params }) => {
    if (!getClusterSetMock(params.id as string)) {
      return humaError(404, "cluster set not found");
    }
    return HttpResponse.json({
      clusters: listClusterSetMembersMock(params.id as string),
    });
  }),

  http.get(`${BASE}/rollouts`, ({ params }) => {
    return HttpResponse.json({
      rollouts: listRolloutMocks(params.org as string),
    });
  }),

  http.get(`${BASE}/rollouts/:id`, ({ params }) => {
    const rollout = pollRolloutMock(params.id as string);
    if (!rollout) return humaError(404, "rollout not found");
    return HttpResponse.json({ rollout });
  }),

  http.get(`${BASE}/rollouts/:id/targets`, ({ params, request }) => {
    const rollout = getRolloutMock(params.id as string);
    if (!rollout) return humaError(404, "rollout not found");
    const url = new URL(request.url);
    const stage = url.searchParams.get("stage");
    const targets = listRolloutTargetsMock(params.id as string);
    return HttpResponse.json({
      targets:
        stage === null
          ? targets
          : targets.filter((t) => t.stage === Number(stage)),
    });
  }),

  http.post(`${BASE}/rollouts/:id/rollback`, ({ params }) => {
    const rollout = rollbackRolloutMock(params.id as string);
    if (!rollout) return humaError(404, "rollout not found");
    return HttpResponse.json({ rollout });
  }),

  http.get(`${BASE}/drift`, ({ request }) => {
    // ListDriftOutputBody carries driftEvents, not drift.
    const status = new URL(request.url).searchParams.get("status");
    const events = listDriftMocks().filter(
      (d) => !status || d.status === status,
    );
    return HttpResponse.json({ driftEvents: events });
  }),

  http.get(`${BASE}/agent-channels`, () => {
    return HttpResponse.json({ channels: listAgentChannelMocks() });
  }),

  http.put(
    `${BASE}/cluster-sets/:id/channels/:channel`,
    async ({ params, request }) => {
      const channel = params.channel as string;
      if (channel !== "stable" && channel !== "canary") {
        return humaError(400, "channel must be stable or canary");
      }
      const body = (await request.json()) as { desiredAgentVersion?: string };
      if (!body.desiredAgentVersion) {
        return humaError(400, "desiredAgentVersion is required");
      }
      const updated = setAgentChannelMock(
        params.id as string,
        channel as AgentChannel,
        body.desiredAgentVersion,
      );
      if (!updated) return humaError(404, "cluster set not found");
      return HttpResponse.json({ channel: updated });
    },
  ),

  // ---- M6.W1: settings — policy packs ----
  http.get(`${BASE}/policy-packs`, ({ params }) =>
    HttpResponse.json({ packs: packsFor(params.org as string) }),
  ),

  http.post(`${BASE}/policy-packs`, async ({ params, request }) => {
    const body = (await request.json()) as CreatePackInputBody;
    if (
      !body.name ||
      !body.engine ||
      !body.version ||
      body.manifests === undefined
    ) {
      return humaError(
        422,
        "validation failed (name, engine, version, manifests are required)",
      );
    }
    return HttpResponse.json({
      pack: createPackMock(params.org as string, body),
    });
  }),

  http.post(`${BASE}/policy-packs/:id/assign`, async ({ params, request }) => {
    const body = (await request.json()) as AssignPackInputBody;
    if (!body.targetType || !body.targetId) {
      return humaError(
        422,
        "validation failed (targetType, targetId are required)",
      );
    }
    const assignment = assignPackMock(params.id as string, body);
    if (!assignment) return humaError(404, "policy pack not found");
    return HttpResponse.json({ assignment });
  }),

  http.delete(
    `${BASE}/policy-packs/:id/assignments/:assignmentId`,
    ({ params }) => {
      if (
        !unassignPackMock(params.id as string, params.assignmentId as string)
      ) {
        return humaError(404, "assignment not found");
      }
      return new HttpResponse(null, { status: 204 });
    },
  ),

  // ---- M6.W1: settings — exemptions ----
  http.get(`${BASE}/exemptions`, ({ params }) =>
    HttpResponse.json({ exemptions: exemptionsFor(params.org as string) }),
  ),

  http.post(`${BASE}/exemptions`, async ({ params, request }) => {
    const body = (await request.json()) as RequestExemptionInputBody;
    if (!body.policyId || !body.reason || !body.expiresAt) {
      return humaError(
        422,
        "validation failed (policyId, reason, expiresAt are required)",
      );
    }
    return HttpResponse.json({
      exemption: requestExemptionMock(params.org as string, body),
    });
  }),

  http.post(`${BASE}/exemptions/:id/decide`, async ({ params, request }) => {
    const body = (await request.json()) as DecideExemptionInputBody;
    const exemption = decideExemptionMock(params.id as string, body.approve);
    if (!exemption) return humaError(404, "exemption not found");
    return HttpResponse.json({ exemption });
  }),

  // ---- M6.W1: settings — compliance ----
  http.get(`${BASE}/policies`, ({ params }) =>
    HttpResponse.json({ policies: policiesFor(params.org as string) }),
  ),

  http.post(`${BASE}/policies/evaluate`, async ({ request }) => {
    const body = (await request.json()) as EvaluateInputBody;
    if (!body.itemId || !body.version || !body.clusterId) {
      return humaError(
        422,
        "validation failed (itemId, version, clusterId are required)",
      );
    }
    return HttpResponse.json({ decision: evaluateMock() });
  }),

  // ---- M6.W1: settings — tenant git config ----
  http.get(`${BASE}/git-config`, ({ params }) => {
    const config = gitConfigFor(params.org as string);
    if (!config) return humaError(404, "git config not found");
    return HttpResponse.json({ config });
  }),

  http.put(`${BASE}/git-config`, async ({ params, request }) => {
    const body = (await request.json()) as GitConfigInputBody;
    if (!body.repo || !body.commitPolicy) {
      return humaError(
        422,
        "validation failed (repo, commitPolicy are required)",
      );
    }
    if (
      body.commitPolicy !== "direct" &&
      body.commitPolicy !== "pull_request"
    ) {
      return humaError(422, "commitPolicy must be direct or pull_request");
    }
    const config = setGitConfigMock(params.org as string, body);
    void config;
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- M1.W5: per-user git connections (W4 usergit endpoints) ----
  http.get(`${BASE}/git-connections`, ({ params }) => {
    const org = params.org as string;
    return HttpResponse.json({
      connections: gitConnectionsFor(org),
      providers: gitProvidersFor(org),
    });
  }),

  http.get(`${BASE}/git-connections/:provider/authorize`, ({ params }) => {
    const org = params.org as string;
    const provider = params.provider as string;
    const failure = policyMockControl.getState().gitAuthorizeError;
    if (failure) return humaError(failure.status, failure.detail);
    const known = gitProvidersFor(org).find((p) => p.id === provider);
    if (!known) return humaError(404, "git provider not configured");
    if (!known.enabled) {
      return humaError(403, `git provider "${provider}" is disabled`);
    }
    connectGitProviderMock(org, provider);
    return HttpResponse.json({
      authorizeUrl: `https://git-provider.example/${provider}/authorize?org=${org}`,
    });
  }),

  http.delete(`${BASE}/git-connections/:provider`, ({ params }) => {
    const org = params.org as string;
    const provider = params.provider as string;
    const failure = policyMockControl.getState().gitDisconnectError;
    if (failure) return humaError(failure.status, failure.detail);
    if (!disconnectGitProviderMock(org, provider)) {
      return humaError(404, "git connection not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- M1.W2: GitOps repo registry (Feature A) ----
  http.get(`${BASE}/git-repos`, ({ params }) => {
    return HttpResponse.json({ repos: gitReposFor(params.org as string) });
  }),

  http.post(`${BASE}/git-repos`, async ({ params, request }) => {
    const body = (await request.json()) as RegisterGitRepoBody;
    if (!body.name || !body.repo) {
      return humaError(422, "validation failed (name, repo are required)");
    }
    if (body.scope === "team" && !body.teamId) {
      return humaError(422, "validation failed (teamId is required for team scope)");
    }
    const row = registerGitRepoMock(params.org as string, body);
    return HttpResponse.json({ repo: row }, { status: 201 });
  }),

  http.get(`${BASE}/git-repos/:id`, ({ params }) => {
    const row = findGitRepo(params.org as string, params.id as string);
    if (!row) return humaError(404, "git repo not found");
    return HttpResponse.json({
      repo: row,
      gitProviderStatus: {
        state: "ok",
        authModel: "platform_app",
        checkedAt: new Date().toISOString(),
      },
    });
  }),

  http.patch(`${BASE}/git-repos/:id`, async ({ params, request }) => {
    const body = (await request.json()) as UpdateGitRepoBody;
    if (body.isDefault === false) {
      return humaError(422, "isDefault=false is rejected; promote another repo instead");
    }
    const row = updateGitRepoMock(params.org as string, params.id as string, body);
    if (!row) return humaError(404, "git repo not found");
    return HttpResponse.json({ repo: row });
  }),

  http.delete(`${BASE}/git-repos/:id`, ({ params, request }) => {
    const org = params.org as string;
    const id = params.id as string;
    const row = findGitRepo(org, id);
    if (!row) return humaError(404, "git repo not found");
    const url = new URL(request.url);
    const force = url.searchParams.get("force") === "true";
    const mode = url.searchParams.get("mode");
    if (row.isDefault && !force) {
      return humaError(409, "cannot unregister the default repo");
    }
    const refs = gitRepoRefCounts(id);
    const totalRefs = refs.instances + refs.addons + refs.clusters;
    if (totalRefs > 0 && !force) {
      return humaError(
        409,
        `repo in use by ${totalRefs} workload(s) (instances=${refs.instances} addons=${refs.addons} clusters=${refs.clusters})`,
      );
    }
    if (force && mode !== "orphan" && mode !== "teardown") {
      return humaError(422, "mode is required with force=true (orphan|teardown)");
    }
    unregisterGitRepoMock(org, id);
    return HttpResponse.json({ unregistered: true, mode: mode ?? undefined });
  }),

  // ---- M3.W2: cluster addons (Feature C) ----
  http.get(`${BASE}/clusters/:id/addons`, ({ params }) => {
    const org = params.org as string;
    const clusterId = params.id as string;
    const cluster = findCluster(clusterId);
    if (!cluster) return humaError(404, "cluster not found");
    return HttpResponse.json({
      addons: addonsForCluster(org, clusterId, cluster.labels),
    });
  }),

  http.post(`${BASE}/clusters/:id/addons/:catalogItem/adopt`, async ({ params, request }) => {
    return adoptAddonResponse(params.org as string, params.id as string, params.catalogItem as string, request);
  }),

  http.post(`${BASE}/clusters/:id/addons/:source/:name/adopt`, async ({ params, request }) => {
    return adoptAddonResponse(params.org as string, params.id as string, `${params.source}/${params.name}`, request);
  }),

  http.patch(`${BASE}/addons/:id`, async ({ params, request }) => {
    const org = params.org as string;
    const body = (await request.json()) as UpdateAddonBody;
    if (body.chartVersion === undefined && body.values === undefined) {
      return humaError(422, "validation failed (at least one of chartVersion, values)");
    }
    const existing = findAddon(org, params.id as string);
    if (!existing) return humaError(404, "addon not found");
    if (existing.state === "discovered") return humaError(409, "addon is not managed");
    const repo = findGitRepo(org, existing.repoId ?? "");
    const row = updateAddonMock(org, existing.id, body, repo?.commitPolicy === "pull_request");
    if (!row) return humaError(404, "addon not found");
    return HttpResponse.json({ addon: row, commitSha: row.commitSha, prUrl: row.prUrl });
  }),

  http.post(`${BASE}/addons/:id/enable-prune`, ({ params }) => {
    const org = params.org as string;
    const row = enablePruneMock(org, params.id as string);
    if (row === null) return humaError(404, "addon not found");
    if (row === "conflict") return humaError(409, "prune already enabled or addon not managed");
    return HttpResponse.json({ addon: row });
  }),

  // ---- Resource-oriented IAM documents and server-side workflows ----
  http.get(`${BASE}/iam/policies`, () => HttpResponse.json(iamPolicyPage)),
  http.get(`${BASE}/iam/roles`, () => HttpResponse.json(iamRolePage)),
  http.get(`${BASE}/iam/role-bindings`, () => HttpResponse.json(iamRoleBindingPage)),
  http.get(`${BASE}/iam/resource-policies`, () => HttpResponse.json(iamResourcePolicyPage)),
  http.get(`${BASE}/iam/reconciliation`, () => HttpResponse.json(iamReconciliation)),
  http.get(`${BASE}/iam/effective`, () => HttpResponse.json(iamEffectivePage)),
  http.post(`${BASE}/iam/plan`, async ({ request }) => {
    const body = (await request.json()) as components["schemas"]["IAMPlanRequest"];
    return HttpResponse.json(mockIAMPlan(body));
  }),
  http.post(`${BASE}/iam/apply`, async ({ request }) => {
    const body = (await request.json()) as { plan: components["schemas"]["IAMPlan"]; idempotencyKey: string };
    return HttpResponse.json({
      revision: body.plan.expectedPolicySetRevision + 1,
      planHash: body.plan.planHash,
      projectionState: "pending_projection",
    } satisfies components["schemas"]["IAMApplyOutcome"]);
  }),
  http.post(`${BASE}/iam/simulate`, () => HttpResponse.json(iamSimulation)),

  // ---- M6.W2: org profile (proposed PATCH route) ----
  http.patch(BASE, async ({ params, request }) => {
    const body = (await request.json()) as { displayName?: string };
    if (!body.displayName) {
      return humaError(422, "validation failed (displayName is required)");
    }
    const org = patchOrgMock(params.org as string, body.displayName);
    if (!org) return humaError(404, "organization not found");
    return HttpResponse.json({
      organization: org,
      teams: teamsFor(params.org as string),
    });
  }),

  // ---- M6.W2: org-wide members (proposed routes) ----
  // M1.W1 Phase A: ?q= filters by email/display name (user picker).
  http.get(`${BASE}/members`, ({ params, request }) => {
    const q = new URL(request.url).searchParams.get("q");
    const members = q
      ? searchOrgMembers(params.org as string, q)
      : orgMembersFor(params.org as string);
    return HttpResponse.json({ members });
  }),

  http.put(`${BASE}/members/:subject`, async ({ params, request }) => {
    const body = (await request.json()) as components["schemas"]["PutMemberInputBody"];
    if (!getOrgMock(params.org as string))
      return humaError(404, "organization not found");
    putOrgMemberMock(params.org as string, params.subject as string, {
      teams: body.teams ?? undefined,
    });
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete(`${BASE}/members/:subject`, ({ params }) => {
    if (!deleteOrgMemberMock(params.org as string, params.subject as string)) {
      return humaError(404, "member not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- M6.W2: teams (list is contract-covered; create/delete proposed) ----
  http.get(`${BASE}/teams`, ({ params }) =>
    HttpResponse.json({ teams: teamsFor(params.org as string) }),
  ),

  http.post(`${BASE}/teams`, async ({ params, request }) => {
    const body = (await request.json()) as components["schemas"]["CreateTeamInputBody"];
    if (!body.name || !/^[a-z0-9][a-z0-9-]*$/.test(body.name)) {
      return humaError(
        422,
        "validation failed (name must be lowercase alphanumeric with dashes)",
      );
    }
    if (!getOrgMock(params.org as string))
      return humaError(404, "organization not found");
    const team = createTeamMock(params.org as string, body.name);
    return HttpResponse.json({ team }, { status: 201 });
  }),

  http.delete(`${BASE}/teams/:team`, ({ params }) => {
    if (!deleteTeamMock(params.org as string, params.team as string)) {
      return humaError(404, "team not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${BASE}/teams/:team/members`, ({ params, request }) => {
    if (!teamsFor(params.org as string).some((t) => t.name === params.team)) {
      return humaError(404, "team not found");
    }
    const q = new URL(request.url).searchParams.get("q")?.trim().toLowerCase();
    let members = teamMembersFor(params.org as string, params.team as string);
    if (q) {
      members = members.filter(
        (m) =>
          m.email.toLowerCase().includes(q) ||
          m.displayName.toLowerCase().includes(q),
      );
    }
    return HttpResponse.json({ members });
  }),

  http.post(`${BASE}/teams/:team/members`, async ({ params, request }) => {
    const body = (await request.json()) as { subject?: string };
    if (!body.subject) {
      return humaError(422, "validation failed (subject is required)");
    }
    if (
      !addTeamMemberMock(
        params.org as string,
        params.team as string,
        body.subject,
      )
    ) {
      return humaError(404, "team not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete(`${BASE}/teams/:team/members/:subject`, ({ params }) => {
    if (
      !removeTeamMemberMock(
        params.org as string,
        params.team as string,
        params.subject as string,
      )
    ) {
      return humaError(404, "member not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- M6.W3: identity — OIDC clients (proposed routes) ----
  http.get(`${BASE}/identity/clients`, ({ params }) =>
    HttpResponse.json({ clients: oidcClientsFor(params.org as string) }),
  ),

  http.post(`${BASE}/identity/clients`, async ({ params, request }) => {
    const body = (await request.json()) as OidcClientInput;
    if (!body.name) {
      return humaError(422, "validation failed (name is required)");
    }
    const client = createOidcClientMock(params.org as string, body);
    return HttpResponse.json(
      {
        client,
        secret:
          client.type === "public"
            ? undefined
            : `sec-${client.clientId}-onetime`,
      },
      { status: 201 },
    );
  }),

  http.patch(`${BASE}/identity/clients/:id`, async ({ params, request }) => {
    const body = (await request.json()) as OidcClientInput;
    if (!body.name) {
      return humaError(422, "validation failed (name is required)");
    }
    const client = updateOidcClientMock(
      params.org as string,
      params.id as string,
      body,
    );
    if (!client) return humaError(404, "client not found");
    return HttpResponse.json({ client });
  }),

  http.delete(`${BASE}/identity/clients/:id`, ({ params }) => {
    if (!deleteOidcClientMock(params.org as string, params.id as string)) {
      return humaError(404, "client not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${BASE}/identity/clients/:id/secret:rotate`, ({ params }) => {
    const client = findOidcClient(params.org as string, params.id as string);
    if (!client) return humaError(404, "client not found");
    if (client.type === "public")
      return humaError(422, "public clients have no secret");
    return HttpResponse.json({
      secret: `sec-${client.clientId}-rotated`,
    });
  }),

  http.get(`${BASE}/identity/scopes`, () =>
    HttpResponse.json({ scopes: oidcScopesCatalog }),
  ),

  // ---- M6.W6: IdP brokering + domains ----
  http.get(`${BASE}/identity/providers`, ({ params }) => {
    const provider = idpProviderFor(params.org as string);
    return HttpResponse.json({ providers: provider ? [provider] : [] });
  }),

  http.post(`${BASE}/identity/providers`, async ({ params, request }) => {
    const body = (await request.json()) as OidcProviderInput;
    const org = params.org as string;
    if (
      !body.alias ||
      !body.issuerUrl ||
      !body.clientId ||
      !body.clientSecret ||
      !body.claimMapping ||
      !Array.isArray(body.domainHints)
    ) {
      return humaError(
        422,
        "validation failed (alias, issuerUrl, clientId, clientSecret, claimMapping, domainHints are required)",
      );
    }
    if (idpProviderFor(org)) {
      return humaError(409, "organization already has an identity provider");
    }
    const conflict = domainClaimConflict(org, body.domainHints);
    if (conflict) {
      return humaError(
        409,
        `domain "${conflict}" is already claimed by another organization`,
      );
    }
    const provider = putIdpProviderMock(org, body);
    return HttpResponse.json({ provider });
  }),

  http.get(`${BASE}/identity/providers/:alias`, ({ params }) => {
    const provider = idpProviderFor(params.org as string);
    if (!provider || provider.alias !== params.alias) {
      return humaError(404, "identity provider not found");
    }
    return HttpResponse.json({ provider });
  }),

  http.patch(`${BASE}/identity/providers/:alias`, async ({ params, request }) => {
    const body = (await request.json()) as components["schemas"]["UpdateBrokeredIdPInputBody"];
    const org = params.org as string;
    const existing = idpProviderFor(org);
    if (!existing || existing.alias !== params.alias) {
      return humaError(404, "identity provider not found");
    }
    if (body.domainHints !== undefined && !Array.isArray(body.domainHints)) {
      return humaError(422, "validation failed (domainHints must be an array)");
    }
    const domainHints = body.domainHints ?? existing.domainHints ?? [];
    const conflict = domainClaimConflict(org, domainHints);
    if (conflict) {
      return humaError(
        409,
        `domain "${conflict}" is already claimed by another organization`,
      );
    }
    const provider = putIdpProviderMock(org, {
      alias: existing.alias,
      issuerUrl: body.issuerUrl ?? existing.issuerUrl,
      clientId: body.clientId ?? existing.clientId,
      clientSecret: body.clientSecret,
      claimMapping: body.claimMapping ?? existing.claimMapping,
      domainHints,
    });
    return HttpResponse.json({ provider });
  }),

  http.delete(`${BASE}/identity/providers/:alias`, ({ params }) => {
    const provider = idpProviderFor(params.org as string);
    if (!provider || provider.alias !== params.alias || !deleteIdpProviderMock(params.org as string)) {
      return humaError(404, "identity provider not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.put(
    `${BASE}/identity/clients/:id/scopes`,
    async ({ params, request }) => {
      const body = (await request.json()) as { scopes?: string[] };
      if (!Array.isArray(body.scopes)) {
        return humaError(422, "validation failed (scopes must be an array)");
      }
      const client = putClientScopesMock(
        params.org as string,
        params.id as string,
        body.scopes,
      );
      if (!client) return humaError(404, "client not found");
      return HttpResponse.json({ client });
    },
  ),

  // ---- M6.W3: canonical approvals configuration ----
  http.get(`${BASE}/approval-config`, ({ params }) => {
    const org = mockPathParam(params.org);
    if (!org || !getOrgMock(org)) return humaError(404, "organization not found");
    return HttpResponse.json(approvalConfigFor(org));
  }),

  http.put(`${BASE}/approval-config`, async ({ params, request }) => {
    const org = mockPathParam(params.org);
    if (!org || !getOrgMock(org)) return humaError(404, "organization not found");
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return humaError(422, "validation failed (invalid JSON body)");
    }
    if (!mockUpdateConfigInput(body)) {
      return humaError(422, "validation failed (invalid canonical approval config)");
    }
    return HttpResponse.json(putApprovalConfigMock(org, body.config));
  }),

  // ---- M6.W4: ESO secret-store registry ----
  http.get(`${BASE}/secret-stores`, ({ params }) =>
    HttpResponse.json({ stores: secretStoresFor(params.org as string) }),
  ),

  http.post(`${BASE}/secret-stores`, async ({ params, request }) => {
    const body = (await request.json()) as CreateSecretStoreInput;
    if (!body.name) {
      return humaError(422, "validation failed (name is required)");
    }
    if (findSecretStore(params.org as string, body.name)) {
      return humaError(409, `secret store "${body.name}" already exists`);
    }
    const store = createSecretStoreMock(params.org as string, body);
    return HttpResponse.json({ store }, { status: 201 });
  }),

  http.patch(`${BASE}/secret-stores/:name`, async ({ params, request }) => {
    const existing = findSecretStore(
      params.org as string,
      params.name as string,
    );
    if (!existing) return humaError(404, "secret store not found");
    // Platform-scope writes require superuser (design §3.2).
    if (existing.scope === "platform") {
      return humaError(403, "platform-scoped secret stores are read-only");
    }
    const body = (await request.json()) as UpdateSecretStoreInput;
    const store = updateSecretStoreMock(
      params.org as string,
      params.name as string,
      body,
    );
    return HttpResponse.json({ store });
  }),

  http.delete(`${BASE}/secret-stores/:name`, ({ params }) => {
    const existing = findSecretStore(
      params.org as string,
      params.name as string,
    );
    if (!existing) return humaError(404, "secret store not found");
    if (existing.scope === "platform") {
      return humaError(403, "platform-scoped secret stores are read-only");
    }
    deleteSecretStoreMock(params.org as string, params.name as string);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${BASE}/secret-stores/:name/status`, ({ params }) => {
    const status = secretStoreStatusFor(
      params.org as string,
      params.name as string,
    );
    if (!status) return humaError(404, "secret store not found");
    return HttpResponse.json({ status });
  }),

  // ---- Notification endpoints (inari-server internal/notifications) ----
  http.get(`${BASE}/notification-endpoints`, ({ params }) =>
    HttpResponse.json({
      endpoints: notificationEndpointsFor(params.org as string),
    }),
  ),

  http.post(`${BASE}/notification-endpoints`, async ({ params, request }) => {
    const body = (await request.json()) as NotificationEndpointInput;
    const err = validateEndpointInput(body, true);
    if (err) return humaError(422, err);
    const endpoint = createNotificationEndpointMock(params.org as string, body);
    return HttpResponse.json({ endpoint });
  }),

  http.put(
    `${BASE}/notification-endpoints/:id`,
    async ({ params, request }) => {
      const existing = findNotificationEndpoint(
        params.org as string,
        params.id as string,
      );
      if (!existing) return humaError(404, "notification endpoint not found");
      const body = (await request.json()) as NotificationEndpointInput;
      const merged = { ...existing, ...body };
      const err = validateEndpointInput(merged, false);
      if (err) return humaError(422, err);
      const endpoint = updateNotificationEndpointMock(
        params.org as string,
        params.id as string,
        body,
      );
      return HttpResponse.json({ endpoint });
    },
  ),

  http.delete(`${BASE}/notification-endpoints/:id`, ({ params }) => {
    if (
      !deleteNotificationEndpointMock(params.org as string, params.id as string)
    ) {
      return humaError(404, "notification endpoint not found");
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${BASE}/notification-endpoints/:id/test`, ({ params }) => {
    const endpoint = findNotificationEndpoint(
      params.org as string,
      params.id as string,
    );
    if (!endpoint) return humaError(404, "notification endpoint not found");
    return HttpResponse.json({
      delivery: {
        id: `nd-${Date.now()}`,
        endpointId: endpoint.id,
        eventType: "notification.test",
        payload: {},
        status: "delivered",
        attempts: 1,
        createdAt: new Date().toISOString(),
        deliveredAt: new Date().toISOString(),
      },
    });
  }),
];

// Mirrors validateEndpoint in inari-server internal/notifications.
const KNOWN_EVENTS = new Set([
  "approval.requested",
  "approval.decided",
  "approval.cancelled",
  "approval.expired",
  "capabilities.ingested",
  "instance.status",
  "deploy.requested",
  "instance.upgraded",
  "drift.detected",
  "drift.resolved",
  "rollout.failed",
  "rollout.completed",
  "rollout.rolled_back",
  "extension.state_changed",
  "scaffold.completed",
  "scaffold.failed",
]);

function validateEndpointInput(
  body: NotificationEndpointInput,
  requireAll: boolean,
): string | null {
  if (requireAll || body.name !== undefined) {
    if (!body.name) return "validation failed (name is required)";
  }
  if (requireAll || body.kind !== undefined) {
    if (body.kind !== "slack" && body.kind !== "webhook") {
      return "validation failed (kind must be slack or webhook)";
    }
  }
  if (requireAll || body.url !== undefined) {
    if (!body.url || !/^https?:\/\//.test(body.url)) {
      return "validation failed (url must be an http(s) URL)";
    }
    if (body.kind === "slack" && body.url && !body.url.startsWith("https://")) {
      return "validation failed (slack endpoints must use https)";
    }
  }
  for (const e of body.events ?? []) {
    if (!KNOWN_EVENTS.has(e)) return "validation failed (unknown event type in events filter)";
  }
  return null;
}

interface CreateZoneRequestBody {
  slug: string;
  displayName: string;
  ouId: string;
  managementAccountId: string;
  region: string;
  tier: string;
  tags?: Record<string, string>;
}
