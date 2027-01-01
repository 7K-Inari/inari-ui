import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  createOrganizationRiceProposal,
  createPlatformRiceProposal,
  finalizeOrganizationRiceProposal,
  finalizePlatformRiceProposal,
  getOrganizationRiceProposal,
  getPlatformRiceProposal,
  listOrganizationRiceProposals,
  listOrganizationRiceRevisions,
  listPlatformRiceProposals,
  listPlatformRiceRevisions,
  patchOrganizationRiceProposal,
  patchPlatformRiceProposal,
  refreshOrganizationRiceReach,
  refreshPlatformRiceReach,
  updateOrganizationRiceScores,
  updatePlatformRiceScores,
} from "@/api/rice";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

type Seen = { method: string; url: URL; body?: unknown };

function capture(method: "get" | "post" | "patch" | "put", pattern: string, response: Record<string, unknown> = {}) {
  const seen: Seen[] = [];
  mockServer.use(http[method](pattern, async ({ request }) => {
    seen.push({ method: request.method, url: new URL(request.url), body: await request.json().catch(() => undefined) });
    return HttpResponse.json(response);
  }));
  return seen;
}

const createInput = {
  title: "Reduce deployment lead time",
  description: "Target the reviewed deployment workflow.",
  population: "active_users",
  window: "30d",
} as const;

describe("RICE API", () => {
  it("lists organization proposals with status and an opaque cursor", async () => {
    const seen = capture("get", "*/api/v1/tenants/acme/rice-proposals", { items: null });
    await expect(listOrganizationRiceProposals("tok", "acme", {
      status: "draft", cursor: "opaque+/=", limit: 2,
    })).resolves.toEqual({ items: [], nextCursor: null });
    expect(seen[0].url.search).toBe("?status=draft&cursor=opaque%2B%2F%3D&limit=2");
  });

  it("lists platform proposals with an exact organization ID filter", async () => {
    const seen = capture("get", "*/api/v1/platform/rice-proposals", { items: [], nextCursor: "next" });
    await expect(listPlatformRiceProposals("tok", {
      org: "018f2b6e-42f4-8abc-9def-1234567890ab", status: "finalized", limit: 25,
    })).resolves.toEqual({ items: [], nextCursor: "next" });
    expect(seen[0].url.searchParams.get("org")).toBe("018f2b6e-42f4-8abc-9def-1234567890ab");
    expect(seen[0].url.searchParams.get("status")).toBe("finalized");
  });

  it("creates organization and instance drafts with the typed Reach input", async () => {
    const org = capture("post", "*/api/v1/tenants/acme/rice-proposals", { id: "org-draft" });
    const platform = capture("post", "*/api/v1/platform/rice-proposals", { id: "instance-draft" });
    await expect(createOrganizationRiceProposal("tok", "acme", createInput)).resolves.toEqual({ id: "org-draft" });
    await expect(createPlatformRiceProposal("tok", createInput)).resolves.toEqual({ id: "instance-draft" });
    expect(org[0].body).toEqual(createInput);
    expect(platform[0].body).toEqual(createInput);
  });

  it("gets exact-owner organization and platform items", async () => {
    const org = capture("get", "*/api/v1/tenants/acme/rice-proposals/org-id", { id: "org-id" });
    const platform = capture("get", "*/api/v1/platform/rice-proposals/platform-id", { id: "platform-id" });
    await expect(getOrganizationRiceProposal("tok", "acme", "org-id")).resolves.toEqual({ id: "org-id" });
    await expect(getPlatformRiceProposal("tok", "platform-id")).resolves.toEqual({ id: "platform-id" });
    expect(org[0].method).toBe("GET");
    expect(platform[0].method).toBe("GET");
  });

  it("sends CAS metadata and Reach mutations to the selected owner", async () => {
    const org = capture("patch", "*/api/v1/tenants/acme/rice-proposals/org-id", { id: "org-id" });
    const platform = capture("put", "*/api/v1/platform/rice-proposals/platform-id/reach", { id: "platform-id" });
    await patchOrganizationRiceProposal("tok", "acme", "org-id", {
      title: "Updated", description: "Reviewed", expectedRevision: 4,
    });
    await refreshPlatformRiceReach("tok", "platform-id", {
      population: "active_organizations", window: "7d", expectedRevision: 7,
    });
    expect(org[0].body).toEqual({ title: "Updated", description: "Reviewed", expectedRevision: 4 });
    expect(platform[0].body).toEqual({ population: "active_organizations", window: "7d", expectedRevision: 7 });
  });

  it("sends score and finalize mutations with the current expected revision", async () => {
    const scores = capture("put", "*/api/v1/tenants/acme/rice-proposals/org-id/scores", { id: "org-id" });
    const finalized = capture("post", "*/api/v1/platform/rice-proposals/platform-id/finalize", { id: "platform-id" });
    await updateOrganizationRiceScores("tok", "acme", "org-id", {
      impact: 2, confidence: 80, effort: 1.25, expectedRevision: 8,
    });
    await finalizePlatformRiceProposal("tok", "platform-id", 9);
    expect(scores[0].body).toEqual({ impact: 2, confidence: 80, effort: 1.25, expectedRevision: 8 });
    expect(finalized[0].body).toEqual({ expectedRevision: 9 });
  });

  it("also exposes the platform score and organization Reach/finalize operations", async () => {
    const reach = capture("put", "*/api/v1/tenants/acme/rice-proposals/org-id/reach", {});
    const patched = capture("patch", "*/api/v1/platform/rice-proposals/platform-id", {});
    const scores = capture("put", "*/api/v1/platform/rice-proposals/platform-id/scores", {});
    const finalized = capture("post", "*/api/v1/tenants/acme/rice-proposals/org-id/finalize", {});
    await refreshOrganizationRiceReach("tok", "acme", "org-id", {
      population: "active_clusters", window: "24h", expectedRevision: 1,
    });
    await patchPlatformRiceProposal("tok", "platform-id", {
      title: "Platform edit", description: "Reviewed", expectedRevision: 2,
    });
    await updatePlatformRiceScores("tok", "platform-id", {
      impact: 0.5, confidence: 100, effort: 0.01, expectedRevision: 2,
    });
    await finalizeOrganizationRiceProposal("tok", "acme", "org-id", 3);
    expect(reach[0].method).toBe("PUT");
    expect(patched[0].body).toEqual({ title: "Platform edit", description: "Reviewed", expectedRevision: 2 });
    expect(scores[0].method).toBe("PUT");
    expect(finalized[0].body).toEqual({ expectedRevision: 3 });
  });

  it("uses numeric after rather than cursor for immutable revision pages", async () => {
    const org = capture("get", "*/api/v1/tenants/acme/rice-proposals/org-id/revisions", { items: null, nextCursor: "3" });
    const platform = capture("get", "*/api/v1/platform/rice-proposals/platform-id/revisions", { items: [] });
    await expect(listOrganizationRiceRevisions("tok", "acme", "org-id", { after: 2, limit: 50 })).resolves.toEqual({ items: [], nextCursor: "3" });
    await expect(listPlatformRiceRevisions("tok", "platform-id", { after: 0 })).resolves.toEqual({ items: [], nextCursor: null });
    expect(org[0].url.search).toBe("?after=2&limit=50");
    expect(org[0].url.searchParams.has("cursor")).toBe(false);
    expect(platform[0].url.search).toBe("?after=0");
  });
});
