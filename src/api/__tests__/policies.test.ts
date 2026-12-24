import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import type { components } from "@/api/__generated__/schema";
import {
  assignPolicyPack,
  createPolicyPack,
  decideExemption,
  evaluatePolicies,
  getApprovalConfig,
  listCatalogVisibility,
  listExemptions,
  listPolicies,
  listPolicyPacks,
  putApprovalConfig,
  putCatalogVisibility,
  requestExemption,
  unassignPolicyPack,
} from "@/api/policies";
import { getGitConfig, putGitConfig } from "@/api/tenants";
import { approvalConfigFor, policyMockControl } from "@/mocks/fixtures/m6";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  mockServer.resetHandlers();
  policyMockControl.reset();
});
afterAll(() => mockServer.close());

describe("policies api", () => {
  it("lists org packs plus platform-global packs", async () => {
    const packs = await listPolicyPacks("tok", "acme");
    expect(packs.map((p) => p.name)).toEqual([
      "baseline-security",
      "platform-guardrails",
    ]);
  });

  it("creates a pack scoped to the org", async () => {
    const pack = await createPolicyPack("tok", "acme", {
      name: "custom-rules",
      engine: "kyverno",
      version: "0.1.0",
      manifests: [],
    });
    expect(pack.orgId).toBe("acme");
    const packs = await listPolicyPacks("tok", "acme");
    expect(packs.some((p) => p.name === "custom-rules")).toBe(true);
  });

  it("assigns and unassigns a pack", async () => {
    const assignment = await assignPolicyPack("tok", "acme", "pp-baseline", {
      targetType: "clusterset",
      targetId: "cs-prod",
    });
    expect(assignment.packId).toBe("pp-baseline");
    expect(assignment.state).toBe("active");
    await expect(
      unassignPolicyPack("tok", "acme", "pp-baseline", assignment.id),
    ).resolves.toBeUndefined();
    await expect(
      unassignPolicyPack("tok", "acme", "pp-baseline", assignment.id),
    ).rejects.toThrow(/not found/i);
  });

  it("lists, requests, and decides exemptions", async () => {
    const before = await listExemptions("tok", "acme");
    expect(before).toHaveLength(2);

    const requested = await requestExemption("tok", "acme", {
      policyId: "pol-max-size",
      reason: "bulk import",
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      scope: {},
    });
    expect(requested.state).toBe("pending");

    const decided = await decideExemption("tok", "acme", "ex-1", { approve: true });
    expect(decided.state).toBe("approved");
  });

  it("lists policies and runs a dry-run evaluation", async () => {
    const policies = await listPolicies("tok", "acme");
    expect(policies).toHaveLength(2);

    const decision = await evaluatePolicies("tok", "acme", {
      itemId: "item-1",
      version: "1.0.0",
      clusterId: "cl-kind-dev",
      spec: {},
    });
    expect(decision.allow).toBe(true);
  });

  it("rejects the all-tenants scope", async () => {
    await expect(listPolicyPacks("tok", "all")).rejects.toThrow(/tenant/i);
  });
});

describe("canonical approval and visibility api", () => {
  const canonicalConfig: components["schemas"]["ApprovalConfig"] = {
    defaultPolicy: "peer",
    approvalTtl: "48h",
    thresholds: [{ kind: "cost", gt: 1000, policy: "platform-admin" }],
    approverGroups: [{ name: "sre", subjects: ["user:a", "user:b"] }],
    autoApprove: [{ kind: "catalog_item", itemIds: ["item-1", "item-2"] }],
  };

  it("returns the full default and stored approval records", async () => {
    const defaults: components["schemas"]["ConfigOutputBody"] = {
      config: { defaultPolicy: "auto", approvalTtl: "168h0m0s" },
      orgId: "org:1",
      updatedAt: null,
    };
    mockServer.use(
      http.get("*/api/v1/tenants/acme/approval-config", () =>
        HttpResponse.json(defaults),
      ),
    );
    await expect(getApprovalConfig("tok", "acme")).resolves.toEqual(defaults);

    const stored: components["schemas"]["ConfigOutputBody"] = {
      config: canonicalConfig,
      orgId: "org:1",
      updatedAt: "2026-10-13T12:00:00Z",
    };
    mockServer.use(
      http.get("*/api/v1/tenants/acme/approval-config", () =>
        HttpResponse.json(stored),
      ),
    );
    await expect(getApprovalConfig("tok", "acme")).resolves.toEqual(stored);
  });

  it("writes the complete config under the nested request envelope", async () => {
    const bodies: unknown[] = [];
    const updated: components["schemas"]["ConfigOutputBody"] = {
      config: canonicalConfig,
      orgId: "org:1",
      updatedAt: "2026-10-13T12:00:00Z",
    };
    mockServer.use(
      http.put("*/api/v1/tenants/acme/approval-config", async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(updated);
      }),
    );
    await expect(putApprovalConfig("tok", "acme", canonicalConfig)).resolves.toEqual(updated);
    expect(bodies).toEqual([{ config: canonicalConfig }]);
    expect(bodies[0]).not.toHaveProperty("orgId");
    expect(bodies[0]).not.toHaveProperty("updatedAt");
    expect(bodies[0]).not.toHaveProperty("updatedBy");
  });

  it("reads visibility items and normalizes a null collection", async () => {
    const entries: components["schemas"]["OrgVisibilityEntry"][] = [
      {
        itemId: "core/postgres-aws",
        name: "postgres-aws",
        displayName: "PostgreSQL AWS",
        visible: false,
        orgHidden: true,
        platformHidden: true,
      },
    ];
    mockServer.use(
      http.get("*/api/v1/tenants/acme/catalog-visibility", () =>
        HttpResponse.json({ items: entries }),
      ),
    );
    await expect(listCatalogVisibility("tok", "acme")).resolves.toEqual(entries);

    mockServer.use(
      http.get("*/api/v1/tenants/acme/catalog-visibility", () =>
        HttpResponse.json({ items: null }),
      ),
    );
    await expect(listCatalogVisibility("tok", "acme")).resolves.toEqual([]);
  });

  it("uses source-qualified and encoded single-segment visibility paths", async () => {
    const paths: string[] = [];
    const bodies: unknown[] = [];
    const capture = async (request: Request) => {
      paths.push(new URL(request.url).pathname);
      bodies.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    };
    mockServer.use(
      http.put("*/api/v1/tenants/acme/catalog-visibility/:source/:name", ({ request }) =>
        capture(request),
      ),
      http.put("*/api/v1/tenants/acme/catalog-visibility/:item", ({ request }) =>
        capture(request),
      ),
    );
    await putCatalogVisibility("tok", "acme", "core/postgres-aws", true);
    await putCatalogVisibility("tok", "acme", "component:payments api", false);
    expect(paths).toEqual([
      "/api/v1/tenants/acme/catalog-visibility/core/postgres-aws",
      "/api/v1/tenants/acme/catalog-visibility/component%3Apayments%20api",
    ]);
    expect(bodies).toEqual([{ visible: true }, { visible: false }]);
  });

  it("rejects legacy approval writes without changing the stored record", async () => {
    const before = approvalConfigFor("acme");
    const response = await fetch("/api/v1/tenants/acme/approval-config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        config: {
          defaultPolicy: "peer",
          approvalTtl: "48h",
          autoApproveRules: [{ action: "deploy", condition: "env == 'dev'" }],
        },
      }),
    });
    expect(response.status).toBe(422);
    expect(approvalConfigFor("acme")).toEqual(before);
  });

  it("does not invent a catalog entry for an unknown visibility update", async () => {
    await expect(putCatalogVisibility("tok", "acme", "core/missing", true)).rejects.toThrow(/not found/i);
    expect(
      policyMockControl.getState().visibility.acme?.some((entry) => entry.itemId === "core/missing"),
    ).toBe(false);
  });

  it("propagates server errors and rejects the all-tenants scope", async () => {
    mockServer.use(
      http.get("*/api/v1/tenants/acme/approval-config", () =>
        HttpResponse.json({ status: 403, detail: "approvals_manage denied" }, { status: 403 }),
      ),
    );
    await expect(getApprovalConfig("tok", "acme")).rejects.toThrow("approvals_manage denied");
    await expect(getApprovalConfig("tok", "all")).rejects.toThrow(/tenant/i);
    await expect(listCatalogVisibility("tok", "all")).rejects.toThrow(/tenant/i);
  });
});

describe("tenant git-config api", () => {
  it("reads the seeded git config", async () => {
    const config = await getGitConfig("tok", "acme");
    expect(config.repo).toBe("acme/acme-inari-state");
    expect(config.commitPolicy).toBe("pull_request");
  });

  it("writes the git config (204) and reflects it on read", async () => {
    await putGitConfig("tok", "acme", {
      repo: "acme/state-v2",
      baseBranch: "main",
      commitPolicy: "direct",
    });
    const config = await getGitConfig("tok", "acme");
    expect(config.repo).toBe("acme/state-v2");
    expect(config.commitPolicy).toBe("direct");
  });

  it("404s for a tenant without config", async () => {
    await expect(getGitConfig("tok", "globex")).rejects.toThrow(/not found/i);
  });
});
