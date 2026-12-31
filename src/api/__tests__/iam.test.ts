import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  applyIAM,
  getEffectiveAccess,
  getIAMReconciliation,
  listIAMPolicies,
  planIAM,
  simulateIAM,
  type IAMPlan,
  type IAMPlanRequest,
} from "@/api/iam";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

const reviewedPlan: IAMPlan = {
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

describe("IAM plan and apply", () => {
  it("resolves the canonical org, plans, and applies with idempotency", async () => {
    const requests: { path: string; body: unknown }[] = [];
    mockServer.use(
      http.get("*/api/v1/tenants/acme", () =>
        HttpResponse.json({
          organization: {
            id: "org:acme",
            slug: "acme",
            displayName: "Acme",
            keycloakOrgId: "kc-acme",
            status: "active",
            createdAt: "2026-01-01T00:00:00Z",
          },
        }),
      ),
      http.post("*/api/v1/tenants/acme/iam/plan", async ({ request }) => {
        requests.push({ path: "plan", body: await request.json() });
        return HttpResponse.json(reviewedPlan);
      }),
      http.post("*/api/v1/tenants/acme/iam/apply", async ({ request }) => {
        requests.push({ path: "apply", body: await request.json() });
        return HttpResponse.json({
          revision: 8,
          planHash: "sha256:plan",
          projectionState: "pending_projection",
        });
      }),
    );
    const request: IAMPlanRequest = {
      orgId: "",
      bundle: {},
      expectedRevision: 7,
    };
    const plan = await planIAM("tok", "acme", request);
    expect(request.orgId).toBe("org:acme");
    await expect(applyIAM("tok", "acme", plan, "change-123")).resolves.toEqual({
      revision: 8,
      planHash: "sha256:plan",
      projectionState: "pending_projection",
    });
    expect(requests).toHaveLength(2);
    expect(requests[0].body).toMatchObject({ orgId: "org:acme", expectedRevision: 7 });
    expect(requests[1].body).toMatchObject({
      idempotencyKey: "change-123",
      plan: { orgId: "org:acme", planHash: "sha256:plan" },
    });
  });
});

describe("IAM inspection", () => {
  it("simulates, reads bounded effective access, lists documents, and reads reconciliation", async () => {
    mockServer.use(
      http.get("*/api/v1/tenants/acme", () =>
        HttpResponse.json({
          organization: {
            id: "org:acme",
            slug: "acme",
            displayName: "Acme",
            keycloakOrgId: "kc-acme",
            status: "active",
            createdAt: "2026-01-01T00:00:00Z",
          },
        }),
      ),
      http.post("*/api/v1/tenants/acme/iam/simulate", async ({ request }) => {
        expect(await request.json()).toMatchObject({
          orgId: "org:acme",
          action: "catalog.items.read",
          resourceIrn: "irn:inari:tenancy:org-acme:catalog_item/core/postgres",
          subjectUserId: "alice",
          clusterId: "cluster-1",
          proposed: { planHash: "sha256:plan" },
        });
        return HttpResponse.json({
          allowed: false,
          reason: "explicit_deny",
          documentHash: "sha256:doc",
          publicationHash: "sha256:pub",
          selectorHash: "sha256:selectors",
        });
      }),
      http.get("*/api/v1/tenants/acme/iam/effective", ({ request }) => {
        const url = new URL(request.url);
        expect(url.searchParams.get("subjectUserId")).toBe("alice");
        expect(url.searchParams.get("action")).toBe("catalog.items.read");
        expect(url.searchParams.get("resourceIrn")).toBe("irn:inari:tenancy:org-acme:catalog_item/core/postgres");
        expect(url.searchParams.get("clusterId")).toBe("cluster-1");
        expect(url.searchParams.get("limit")).toBe("25");
        expect(url.searchParams.get("after")).toBe("cursor-1");
        return HttpResponse.json({
          entries: [{
            subjectUserId: "alice",
            action: "catalog.items.read",
            resourceIrn: "irn:inari:tenancy:org-acme:catalog_item/core/postgres",
            clusterId: "cluster-1",
            explanation: {
              allowed: true,
              reason: "allowed",
              documentHash: "sha256:doc",
              publicationHash: "sha256:pub",
              selectorHash: "sha256:selectors",
            },
          }],
          nextCursor: "cursor-2",
        });
      }),
      http.get("*/api/v1/tenants/acme/iam/policies", ({ request }) => {
        expect(new URL(request.url).searchParams.get("limit")).toBe("25");
        expect(new URL(request.url).searchParams.get("after")).toBe("cursor-1");
        return HttpResponse.json({
          policies: [{
            id: "policy-1",
            policy: { orgId: "org:acme", name: "reader", statements: [] },
            origin: "custom",
            activeVersion: 1,
            contentHash: "sha256:policy",
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          }],
          nextCursor: "cursor-2",
        });
      }),
      http.get("*/api/v1/tenants/acme/iam/reconciliation", () =>
        HttpResponse.json({
          orgId: "org:acme",
          desiredPolicyRevision: 8,
          appliedPolicyRevision: 8,
          state: "converged",
          retryCount: 0,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        }),
      ),
    );
    await expect(simulateIAM("tok", "acme", {
      orgId: "",
      action: "catalog.items.read",
      resourceIrn: "irn:inari:tenancy:org-acme:catalog_item/core/postgres",
      subjectUserId: "alice",
      clusterId: "cluster-1",
      proposed: reviewedPlan,
    })).resolves.toMatchObject({ allowed: false, reason: "explicit_deny" });
    await expect(getEffectiveAccess("tok", "acme", {
      subjectUserId: "alice",
      action: "catalog.items.read",
      resourceIrn: "irn:inari:tenancy:org-acme:catalog_item/core/postgres",
      clusterId: "cluster-1",
      limit: 25,
      after: "cursor-1",
    })).resolves.toMatchObject({ nextCursor: "cursor-2" });
    await expect(listIAMPolicies("tok", "acme", { limit: 25, after: "cursor-1" })).resolves.toMatchObject({ nextCursor: "cursor-2" });
    await expect(getIAMReconciliation("tok", "acme")).resolves.toMatchObject({
      orgId: "org:acme",
      desiredPolicyRevision: 8,
      appliedPolicyRevision: 8,
      state: "converged",
    });
  });
});

describe("IAM isolation and bounds", () => {
  it("rejects foreign organizations before writes and enforces effective-page limits", async () => {
    let writes = 0;
    mockServer.use(
      http.get("*/api/v1/tenants/acme", () =>
        HttpResponse.json({
          organization: {
            id: "org:acme",
            slug: "acme",
            displayName: "Acme",
            keycloakOrgId: "kc-acme",
            status: "active",
            createdAt: "2026-01-01T00:00:00Z",
          },
        }),
      ),
      http.post("*/api/v1/tenants/acme/iam/*", () => {
        writes += 1;
        return HttpResponse.json({});
      }),
    );

    await expect(planIAM("tok", "acme", {
      orgId: "org:other",
      bundle: {},
    })).rejects.toThrow(/does not match/);
    await expect(applyIAM("tok", "acme", {
      ...reviewedPlan,
      orgId: "org:other",
    }, "change-123")).rejects.toThrow(/does not match/);
    await expect(simulateIAM("tok", "acme", {
      orgId: "org:other",
      action: "catalog.items.read",
      resourceIrn: "irn:inari:tenancy:org-other:catalog_item/core/postgres",
    })).rejects.toThrow(/does not match/);

    for (const limit of [0, 201, 1.5, Number.NaN]) {
      await expect(getEffectiveAccess("tok", "acme", { limit })).rejects.toThrow(/between 1 and 200/);
    }
    expect(writes).toBe(0);
  });
});
