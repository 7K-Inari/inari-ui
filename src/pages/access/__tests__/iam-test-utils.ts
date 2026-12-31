import { http, HttpResponse } from "msw";

import { mockServer } from "@/mocks/server";

export const reviewedIAMPlan = {
  orgId: "org:acme",
  expectedPolicySetRevision: 7,
  bundle: {},
  documentChanges: [],
  guardrail: { allowed: true },
  planHash: "sha256:plan",
  baseDocumentHash: "sha256:base",
  documentHash: "sha256:doc",
  publicationHash: "sha256:pub",
  relationships: { grant: 1, grantHash: "sha256:grant", retract: 0, retractHash: "sha256:retract" },
  resourceHash: "sha256:resources",
  selectorHash: "sha256:selectors",
  sourceGenerationHash: "sha256:generations",
  approvalRequired: false,
};

export function useIAMHandlers() {
  mockServer.use(
    http.get("*/api/v1/tenants/acme", () => HttpResponse.json({
      organization: { id: "org:acme", slug: "acme", displayName: "Acme", keycloakOrgId: "kc-acme", status: "active", createdAt: "2026-01-01T00:00:00Z" },
    })),
    http.get("*/api/v1/tenants/acme/iam/policies", () => HttpResponse.json({
      policies: [{ id: "policy-reader", policy: { orgId: "org:acme", name: "reader", statements: [] }, origin: "custom", activeVersion: 1, contentHash: "sha256:reader", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
    })),
    http.get("*/api/v1/tenants/acme/iam/roles", () => HttpResponse.json({
      roles: [{ id: "role-auditor", role: { orgId: "org:acme", name: "auditor", policyRefs: ["reader"] }, origin: "custom", activeVersion: 1, contentHash: "sha256:role", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
    })),
    http.get("*/api/v1/tenants/acme/iam/role-bindings", () => HttpResponse.json({
      roleBindings: [{ id: "binding-admins", binding: { orgId: "org:acme", name: "admins", roleRef: "auditor", subjects: [] }, origin: "custom", activeVersion: 1, active: true, contentHash: "sha256:binding", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
    })),
    http.get("*/api/v1/tenants/acme/iam/resource-policies", () => HttpResponse.json({
      resourcePolicies: [{ id: "resource-public", policy: { orgId: "org:acme", name: "public-catalog", statements: [] }, ownership: "organization", origin: "custom", activeVersion: 1, contentHash: "sha256:resource", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
    })),
    http.post("*/api/v1/tenants/acme/iam/plan", () => HttpResponse.json(reviewedIAMPlan)),
    http.post("*/api/v1/tenants/acme/iam/apply", () => HttpResponse.json({ revision: 8, planHash: "sha256:plan", projectionState: "pending_projection" })),
    http.get("*/api/v1/tenants/acme/iam/effective", () => HttpResponse.json({
      entries: [{ subjectUserId: "alice", action: "catalog.items.read", resourceIrn: "irn:inari:tenancy:org-acme:catalog_item/core/postgres", clusterId: "cluster-1", explanation: { allowed: true, reason: "allowed", documentHash: "sha256:doc", publicationHash: "sha256:pub", selectorHash: "sha256:selectors" } }],
      nextCursor: "cursor-2",
    })),
    http.post("*/api/v1/tenants/acme/iam/simulate", () => HttpResponse.json({ allowed: false, reason: "explicit_deny", documentHash: "sha256:doc", publicationHash: "sha256:pub", selectorHash: "sha256:selectors" })),
    http.get("*/api/v1/tenants/acme/iam/reconciliation", () => HttpResponse.json({
      orgId: "org:acme", desiredPolicyRevision: 8, appliedPolicyRevision: 8, state: "converged", retryCount: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
    })),
  );
}
