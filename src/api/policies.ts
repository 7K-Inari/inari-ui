import { apiFetch } from "@/api/client";
import type { components } from "@/api/__generated__/schema";
import { parseCanonicalItemID } from "@/api/identity";
import { resolveTenant } from "@/tenant/current";

// Policy governance REST surface (inari-server, huma): policy packs,
// exemptions, and dry-run compliance evaluation. All shapes come from the
// pinned OpenAPI contract (openapi/openapi.yaml) — never hand-write server
// shapes here; view models stay thin aliases over the generated schemas.

type PolicyPack = components["schemas"]["PolicyPack"];
type PolicyAssignment = components["schemas"]["PolicyAssignment"];
type Exemption = components["schemas"]["Exemption"];
type Policy = components["schemas"]["Policy"];
type PolicyDecision = components["schemas"]["PolicyDecision"];
type ListPacksOutputBody = components["schemas"]["ListPacksOutputBody"];
type PackOutputBody = components["schemas"]["PackOutputBody"];
type AssignPackOutputBody = components["schemas"]["AssignPackOutputBody"];
type ListExemptionsOutputBody = components["schemas"]["ListExemptionsOutputBody"];
type ExemptionOutputBody = components["schemas"]["ExemptionOutputBody"];
type ListPoliciesOutputBody = components["schemas"]["ListPoliciesOutputBody"];
type EvaluateOutputBody = components["schemas"]["EvaluateOutputBody"];

export type CreatePackRequest = components["schemas"]["CreatePackInputBody"];
export type AssignPackRequest = components["schemas"]["AssignPackInputBody"];
export type RequestExemptionRequest = components["schemas"]["RequestExemptionInputBody"];
export type DecideExemptionRequest = components["schemas"]["DecideExemptionInputBody"];
export type EvaluatePoliciesRequest = components["schemas"]["EvaluateInputBody"];

function tenantPath(tenant: string): string {
  return `/tenants/${encodeURIComponent(resolveTenant(tenant))}`;
}

// ---- policy packs ----

export async function listPolicyPacks(
  token: string | undefined,
  tenant: string,
): Promise<PolicyPack[]> {
  const res = await apiFetch<ListPacksOutputBody>(
    `${tenantPath(tenant)}/policy-packs`,
    { token },
  );
  return res.packs ?? [];
}

export async function createPolicyPack(
  token: string | undefined,
  tenant: string,
  body: CreatePackRequest,
): Promise<PolicyPack> {
  const res = await apiFetch<PackOutputBody>(
    `${tenantPath(tenant)}/policy-packs`,
    { token, method: "POST", body },
  );
  return res.pack;
}

export async function assignPolicyPack(
  token: string | undefined,
  tenant: string,
  packId: string,
  body: AssignPackRequest,
): Promise<PolicyAssignment> {
  const res = await apiFetch<AssignPackOutputBody>(
    `${tenantPath(tenant)}/policy-packs/${encodeURIComponent(packId)}/assign`,
    { token, method: "POST", body },
  );
  return res.assignment;
}

export async function unassignPolicyPack(
  token: string | undefined,
  tenant: string,
  packId: string,
  assignmentId: string,
): Promise<void> {
  await apiFetch<unknown>(
    `${tenantPath(tenant)}/policy-packs/${encodeURIComponent(packId)}/assignments/${encodeURIComponent(assignmentId)}`,
    { token, method: "DELETE" },
  );
}

// ---- exemptions ----

export async function listExemptions(
  token: string | undefined,
  tenant: string,
): Promise<Exemption[]> {
  const res = await apiFetch<ListExemptionsOutputBody>(
    `${tenantPath(tenant)}/exemptions`,
    { token },
  );
  return res.exemptions ?? [];
}

export async function requestExemption(
  token: string | undefined,
  tenant: string,
  body: RequestExemptionRequest,
): Promise<Exemption> {
  const res = await apiFetch<ExemptionOutputBody>(
    `${tenantPath(tenant)}/exemptions`,
    { token, method: "POST", body },
  );
  return res.exemption;
}

export async function decideExemption(
  token: string | undefined,
  tenant: string,
  id: string,
  body: DecideExemptionRequest,
): Promise<Exemption> {
  const res = await apiFetch<ExemptionOutputBody>(
    `${tenantPath(tenant)}/exemptions/${encodeURIComponent(id)}/decide`,
    { token, method: "POST", body },
  );
  return res.exemption;
}

// ---- compliance ----

export async function listPolicies(
  token: string | undefined,
  tenant: string,
): Promise<Policy[]> {
  const res = await apiFetch<ListPoliciesOutputBody>(
    `${tenantPath(tenant)}/policies`,
    { token },
  );
  return res.policies ?? [];
}

export async function evaluatePolicies(
  token: string | undefined,
  tenant: string,
  body: EvaluatePoliciesRequest,
): Promise<PolicyDecision> {
  const res = await apiFetch<EvaluateOutputBody>(
    `${tenantPath(tenant)}/policies/evaluate`,
    { token, method: "POST", body },
  );
  return res.decision;
}

// ---- catalog visibility (tenant overlay) ----

export type ListOrgVisibilityOutputBody = components["schemas"]["ListOrgVisibilityOutputBody"];
export type OrgVisibilityEntry = components["schemas"]["OrgVisibilityEntry"];
export type OrgVisibilityInputBody = components["schemas"]["OrgVisibilityInputBody"];

export async function listCatalogVisibility(
  token: string | undefined,
  tenant: string,
): Promise<OrgVisibilityEntry[]> {
  const res = await apiFetch<ListOrgVisibilityOutputBody>(
    `${tenantPath(tenant)}/catalog-visibility`,
    { token },
  );
  return res.items ?? [];
}

export async function putCatalogVisibility(
  token: string | undefined,
  tenant: string,
  itemId: string,
  visible: boolean,
): Promise<void> {
  const canonical = parseCanonicalItemID(itemId);
  const itemPath = canonical
    ? `${encodeURIComponent(canonical.source)}/${encodeURIComponent(canonical.name)}`
    : encodeURIComponent(itemId);
  const body: OrgVisibilityInputBody = { visible };
  await apiFetch<unknown>(
    `${tenantPath(tenant)}/catalog-visibility/${itemPath}`,
    { token, method: "PUT", body },
  );
}

// ---- approvals configuration ----

export type ConfigOutputBody = components["schemas"]["ConfigOutputBody"];
export type UpdateConfigInputBody = components["schemas"]["UpdateConfigInputBody"];
export type ApprovalConfig = components["schemas"]["ApprovalConfig"];
export type ApprovalThreshold = components["schemas"]["ApprovalThreshold"];
export type ApproverGroup = components["schemas"]["ApproverGroup"];
export type AutoApproveRule = components["schemas"]["AutoApproveRule"];

export async function getApprovalConfig(
  token: string | undefined,
  tenant: string,
): Promise<ConfigOutputBody> {
  return apiFetch<ConfigOutputBody>(
    `${tenantPath(tenant)}/approval-config`,
    { token },
  );
}

export async function putApprovalConfig(
  token: string | undefined,
  tenant: string,
  config: ApprovalConfig,
): Promise<ConfigOutputBody> {
  const body: UpdateConfigInputBody = { config };
  return apiFetch<ConfigOutputBody>(
    `${tenantPath(tenant)}/approval-config`,
    { token, method: "PUT", body },
  );
}
