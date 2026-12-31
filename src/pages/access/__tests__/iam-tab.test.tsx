import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { IAMTab } from "@/pages/access/iam-tab";
import { mockServer } from "@/mocks/server";

vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "test-token", parsedToken: {} }),
}));
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "acme" }),
}));
let mockCanManageIAM = true;
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => ({
    canCreateOrganizations: false,
    tenants: { acme: { canManageMembers: true, canManageTeams: true, canManageRbac: mockCanManageIAM } },
  }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
beforeEach(() => { mockCanManageIAM = true; });
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

const plan = {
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

function useIAMHandlers() {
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
    http.post("*/api/v1/tenants/acme/iam/plan", () => HttpResponse.json(plan)),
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

function renderIAMTab() {
  return render(<MemoryRouter><IAMTab /></MemoryRouter>);
}

describe("IAMTab", () => {
  it("supports document, plan/apply, effective-access, simulation, and reconciliation workflows", async () => {
    useIAMHandlers();
    const user = userEvent.setup();
    renderIAMTab();

    expect(await screen.findByText("reader")).toBeInTheDocument();
    expect(screen.getByText("auditor")).toBeInTheDocument();
    expect(screen.getByText("admins")).toBeInTheDocument();
    expect(screen.getByText("public-catalog")).toBeInTheDocument();
    expect(screen.getByText("converged")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Review plan" }));
    expect(await screen.findByText("sha256:plan")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply plan" }));
    expect(await screen.findByText("pending_projection")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Inspect access" }));
    expect(await screen.findByText("catalog.items.read")).toBeInTheDocument();
    expect(screen.getByText(/cursor-2/)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Action"), "catalog.items.read");
    await user.type(
      screen.getByLabelText("Exact resource IRN"),
      "irn:inari:tenancy:org-acme:catalog_item/core/postgres",
    );
    await user.click(screen.getByRole("button", { name: "Simulate access" }));
    expect(await screen.findByText(/explicit_deny/)).toBeInTheDocument();
  });

  it("keeps inspection available while disabling writes without IAM management", async () => {
    mockCanManageIAM = false;
    useIAMHandlers();
    renderIAMTab();

    expect(await screen.findByText("reader")).toBeInTheDocument();
    expect(screen.getByText("Read-only")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review plan" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Apply plan" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Inspect access" })).toBeEnabled();
  });

  it("submits high-risk plans for server-side approval handling", async () => {
    useIAMHandlers();
    mockServer.use(
      http.post("*/api/v1/tenants/acme/iam/plan", () => HttpResponse.json({ ...plan, approvalRequired: true })),
      http.post("*/api/v1/tenants/acme/iam/apply", () => HttpResponse.json({
        revision: 7,
        planHash: "sha256:plan",
        projectionState: "pending_approval",
        approvalId: "approval-123",
      })),
    );
    const user = userEvent.setup();
    renderIAMTab();

    expect(await screen.findByText("reader")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Review plan" }));
    expect(await screen.findByText(/Approval required: true/)).toBeInTheDocument();
    const apply = screen.getByRole("button", { name: "Apply plan" });
    expect(apply).toBeEnabled();
    await user.click(apply);
    expect(await screen.findByText("pending_approval")).toBeInTheDocument();
    expect(screen.getByText("approval-123")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "approvals inbox" })).toHaveAttribute("href", "/acme/approvals");
  });

  it("disables apply when the last-effective-admin guardrail rejects the plan", async () => {
    useIAMHandlers();
    mockServer.use(http.post("*/api/v1/tenants/acme/iam/plan", () => HttpResponse.json({ ...plan, guardrail: { allowed: false } })));
    const user = userEvent.setup();
    renderIAMTab();

    expect(await screen.findByText("reader")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Review plan" }));
    expect(await screen.findByText(/Last-effective-admin guardrail: rejected/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply plan" })).toBeDisabled();
  });
});
