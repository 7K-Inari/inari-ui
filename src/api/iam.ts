import { apiFetch } from "@/api/client";
import type { components } from "@/api/__generated__/schema";
import { resolveTenant } from "@/tenant/current";

export type IAMPlan = components["schemas"]["IAMPlan"];
export type IAMPlanRequest = components["schemas"]["IAMPlanRequest"];
export type IAMApplyOutcome = components["schemas"]["IAMApplyOutcome"];
export type IAMSimulationRequest = components["schemas"]["IAMSimulationRequest"];
export type IAMExplanation = components["schemas"]["IAMExplanation"];
export type IAMEffectivePage = components["schemas"]["IAMEffectivePage"];
export type IAMProjectionStatus = components["schemas"]["IAMProjectionStatus"];
export type IAMPolicyPage = components["schemas"]["IAMPolicyPage"];
export type IAMRolePage = components["schemas"]["IAMRolePage"];
export type IAMRoleBindingPage = components["schemas"]["IAMRoleBindingPage"];
export type IAMResourcePolicyPage = components["schemas"]["IAMResourcePolicyPage"];

function tenantPath(tenant: string): string {
  return `/tenants/${encodeURIComponent(resolveTenant(tenant))}`;
}

async function resolveIAMOrgID(token: string | undefined, tenant: string): Promise<string> {
  const res = await apiFetch<components["schemas"]["TenantOutputBody"]>(tenantPath(tenant), { token });
  if (!res.organization.id) throw new Error("organization ID is missing");
  return res.organization.id;
}

export async function planIAM(
  token: string | undefined,
  tenant: string,
  request: IAMPlanRequest,
): Promise<IAMPlan> {
  const orgID = await resolveIAMOrgID(token, tenant);
  if (request.orgId && request.orgId !== orgID) {
    throw new Error(`bundle organization ${request.orgId} does not match ${orgID}`);
  }
  request.orgId = orgID;
  return apiFetch<IAMPlan>(`${tenantPath(tenant)}/iam/plan`, {
    token,
    method: "POST",
    body: request,
  });
}

export async function applyIAM(
  token: string | undefined,
  tenant: string,
  plan: IAMPlan,
  idempotencyKey: string,
): Promise<IAMApplyOutcome> {
  const orgID = await resolveIAMOrgID(token, tenant);
  if (plan.orgId !== orgID) {
    throw new Error(`plan organization ${plan.orgId} does not match ${orgID}`);
  }
  if (!idempotencyKey) throw new Error("idempotency key is required");
  return apiFetch<IAMApplyOutcome>(`${tenantPath(tenant)}/iam/apply`, {
    token,
    method: "POST",
    body: { plan, idempotencyKey },
  });
}

export async function simulateIAM(
  token: string | undefined,
  tenant: string,
  request: IAMSimulationRequest,
): Promise<IAMExplanation> {
  const orgID = await resolveIAMOrgID(token, tenant);
  if (request.orgId && request.orgId !== orgID) {
    throw new Error(`simulation organization ${request.orgId} does not match ${orgID}`);
  }
  request.orgId = orgID;
  return apiFetch<IAMExplanation>(`${tenantPath(tenant)}/iam/simulate`, {
    token,
    method: "POST",
    body: request,
  });
}

export interface EffectiveIAMFilters {
  subjectUserId?: string;
  action?: string;
  resourceIrn?: string;
  clusterId?: string;
  limit?: number;
  after?: string;
}

export async function getEffectiveAccess(
  token: string | undefined,
  tenant: string,
  filters: EffectiveIAMFilters = {},
): Promise<IAMEffectivePage> {
  const query = new URLSearchParams();
  if (filters.subjectUserId) query.set("subjectUserId", filters.subjectUserId);
  if (filters.action) query.set("action", filters.action);
  if (filters.resourceIrn) query.set("resourceIrn", filters.resourceIrn);
  if (filters.clusterId) query.set("clusterId", filters.clusterId);
  if (filters.limit !== undefined) {
    if (!Number.isInteger(filters.limit) || filters.limit < 1 || filters.limit > 200) {
      throw new Error("page limit must be an integer between 1 and 200");
    }
    query.set("limit", String(filters.limit));
  }
  if (filters.after) query.set("after", filters.after);
  const suffix = query.size ? `?${query.toString()}` : "";
  return apiFetch<IAMEffectivePage>(`${tenantPath(tenant)}/iam/effective${suffix}`, { token });
}

export async function getIAMReconciliation(
  token: string | undefined,
  tenant: string,
): Promise<IAMProjectionStatus> {
  return apiFetch<IAMProjectionStatus>(`${tenantPath(tenant)}/iam/reconciliation`, { token });
}

interface IAMPageFilters {
  limit?: number;
  after?: string;
}

function pageQuery(filters: IAMPageFilters): string {
  const query = new URLSearchParams();
  if (filters.limit !== undefined) query.set("limit", String(filters.limit));
  if (filters.after) query.set("after", filters.after);
  return query.size ? `?${query.toString()}` : "";
}

export async function listIAMPolicies(token: string | undefined, tenant: string, filters: IAMPageFilters = {}): Promise<IAMPolicyPage> {
  return apiFetch<IAMPolicyPage>(`${tenantPath(tenant)}/iam/policies${pageQuery(filters)}`, { token });
}

export async function listIAMRoles(token: string | undefined, tenant: string, filters: IAMPageFilters = {}): Promise<IAMRolePage> {
  return apiFetch<IAMRolePage>(`${tenantPath(tenant)}/iam/roles${pageQuery(filters)}`, { token });
}

export async function listIAMRoleBindings(token: string | undefined, tenant: string, filters: IAMPageFilters = {}): Promise<IAMRoleBindingPage> {
  return apiFetch<IAMRoleBindingPage>(`${tenantPath(tenant)}/iam/role-bindings${pageQuery(filters)}`, { token });
}

export async function listIAMResourcePolicies(token: string | undefined, tenant: string, filters: IAMPageFilters = {}): Promise<IAMResourcePolicyPage> {
  return apiFetch<IAMResourcePolicyPage>(`${tenantPath(tenant)}/iam/resource-policies${pageQuery(filters)}`, { token });
}
