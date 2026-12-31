import type { components } from "@/api/__generated__/schema";

const ORG_ID = "t-acme";
const CREATED_AT = "2026-10-01T00:00:00Z";
const UPDATED_AT = "2026-10-13T12:00:00Z";

export const iamPolicyPage: components["schemas"]["IAMPolicyPage"] = {
  policies: [{
    id: "policy-reader",
    policy: { orgId: ORG_ID, name: "reader", displayName: "Catalog reader", statements: [] },
    origin: "custom",
    activeVersion: 1,
    contentHash: "sha256:reader",
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT,
  }],
};

export const iamRolePage: components["schemas"]["IAMRolePage"] = {
  roles: [{
    id: "role-auditor",
    role: { orgId: ORG_ID, name: "auditor", displayName: "Auditor", policyRefs: ["reader"] },
    origin: "custom",
    activeVersion: 1,
    contentHash: "sha256:role",
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT,
  }],
};

export const iamRoleBindingPage: components["schemas"]["IAMRoleBindingPage"] = {
  roleBindings: [{
    id: "binding-admins",
    binding: { orgId: ORG_ID, name: "admins", displayName: "Administrators", roleRef: "auditor", subjects: [] },
    origin: "custom",
    activeVersion: 1,
    active: true,
    contentHash: "sha256:binding",
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT,
  }],
};

export const iamResourcePolicyPage: components["schemas"]["IAMResourcePolicyPage"] = {
  resourcePolicies: [{
    id: "resource-public",
    policy: { orgId: ORG_ID, name: "public-catalog", displayName: "Public catalog", statements: [] },
    ownership: "organization",
    origin: "custom",
    activeVersion: 1,
    contentHash: "sha256:resource",
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT,
  }],
};

export const iamReconciliation: components["schemas"]["IAMProjectionStatus"] = {
  orgId: ORG_ID,
  desiredPolicyRevision: 8,
  appliedPolicyRevision: 8,
  state: "converged",
  retryCount: 0,
  createdAt: CREATED_AT,
  updatedAt: UPDATED_AT,
};

export function mockIAMPlan(request: components["schemas"]["IAMPlanRequest"]): components["schemas"]["IAMPlan"] {
  return {
    orgId: request.orgId,
    expectedPolicySetRevision: request.expectedRevision ?? 7,
    bundle: request.bundle,
    deletes: request.deletes,
    documentChanges: [],
    guardrail: { allowed: true, retainedAdministrators: ["u-admin"] },
    planHash: "sha256:plan",
    baseDocumentHash: "sha256:base",
    documentHash: "sha256:documents",
    publicationHash: "sha256:publications",
    relationships: { grant: 0, grantHash: "sha256:grant", retract: 0, retractHash: "sha256:retract" },
    resourceHash: "sha256:resources",
    selectorHash: "sha256:selectors",
    sourceGenerationHash: "sha256:generations",
    approvalRequired: false,
  };
}

export const iamEffectivePage: components["schemas"]["IAMEffectivePage"] = {
  entries: [{
    subjectUserId: "u-admin",
    action: "catalog.items.read",
    resourceIrn: "irn:inari:tenancy:t-acme:catalog_item/core/postgresql-aws",
    explanation: {
      allowed: true,
      reason: "allowed",
      documentHash: "sha256:documents",
      publicationHash: "sha256:publications",
      selectorHash: "sha256:selectors",
    },
  }],
};

export const iamSimulation: components["schemas"]["IAMExplanation"] = {
  allowed: false,
  reason: "explicit_deny",
  documentHash: "sha256:documents",
  publicationHash: "sha256:publications",
  selectorHash: "sha256:selectors",
};
