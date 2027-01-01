import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getOrganizationAdoption, getOrganizationDORA } from "@/api/adoption";
import { recordAdoptionLogin } from "@/api/activity";
import { ApiError } from "@/api/client";
import {
  createOrganizationRiceProposal,
  finalizeOrganizationRiceProposal,
  getOrganizationRiceProposal,
  listOrganizationRiceRevisions,
  listPlatformRiceProposals,
  patchOrganizationRiceProposal,
  updateOrganizationRiceScores,
} from "@/api/rice";
import { mockServer } from "@/mocks/server";

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterAll(() => mockServer.close());

describe("default analytics MSW contract", () => {
  it("serves fresh adoption, unknown DORA, and a fixed login receipt", async () => {
    await expect(getOrganizationAdoption("tok", "acme", "24h")).resolves.toMatchObject({
      meta: { window: "24h", refreshStatus: "fresh", ruleVersion: "adoption-rules-v1" },
    });
    await expect(getOrganizationDORA("tok", "acme", "2026-12")).resolves.toMatchObject({
      status: "unknown",
      reason: "no_reviewed_result",
    });
    await expect(recordAdoptionLogin("tok", "acme", "018f2b6e-42f4-8abc-9def-1234567890ab")).resolves.toBe(false);
  });

  it("keeps created mock owner IDs stable per tenant and exact for platform filtering", async () => {
    const input = { title: "Owner scoped mock", description: "", population: "active_users", window: "24h" } as const;
    const acme = await createOrganizationRiceProposal("tok", "acme", input);
    const globex = await createOrganizationRiceProposal("tok", "globex", input);
    const globexAgain = await createOrganizationRiceProposal("tok", "globex", { ...input, title: "Second Globex mock" });
    expect(acme.orgId).toBe("018f2b6e-42f4-8abc-9def-1234567890ab");
    expect(globex.orgId).toBeDefined();
    expect(globex.orgId).not.toBe(acme.orgId);
    expect(globexAgain.orgId).toBe(globex.orgId);
    expect(globex.head.reach?.orgId).toBe(globex.orgId);

    const filtered = await listPlatformRiceProposals("tok", { org: globex.orgId });
    expect(filtered.items.map((proposal) => proposal.id)).toEqual(expect.arrayContaining([globex.id, globexAgain.id]));
    expect(filtered.items.map((proposal) => proposal.id)).not.toContain(acme.id);
  });

  it("enforces RICE CAS, incomplete/finalized errors, and immutable revision history", async () => {
    const created = await createOrganizationRiceProposal("tok", "acme", {
      title: "Mock CAS proposal",
      description: "Exercise the mock server contract.",
      population: "active_users",
      window: "24h",
    });
    expect(created.currentRevision).toBe(1);

    const patched = await patchOrganizationRiceProposal("tok", "acme", created.id, {
      title: "Mock CAS proposal updated",
      description: created.description,
      expectedRevision: 1,
    });
    expect(patched.currentRevision).toBe(2);
    await expect(patchOrganizationRiceProposal("tok", "acme", created.id, {
      title: "Stale writer",
      description: "No revision should be appended.",
      expectedRevision: 1,
    })).rejects.toMatchObject<Partial<ApiError>>({ status: 409 });

    const scored = await updateOrganizationRiceScores("tok", "acme", created.id, {
      impact: 2,
      confidence: 80,
      effort: 1.25,
      expectedRevision: 2,
    });
    expect(scored.currentRevision).toBe(3);
    const finalized = await finalizeOrganizationRiceProposal("tok", "acme", created.id, 3);
    expect(finalized).toMatchObject({ status: "finalized", currentRevision: 4 });

    await expect(updateOrganizationRiceScores("tok", "acme", created.id, {
      impact: 1,
      confidence: 50,
      effort: 2,
      expectedRevision: 4,
    })).rejects.toMatchObject<Partial<ApiError>>({ status: 409 });

    const [stored, history] = await Promise.all([
      getOrganizationRiceProposal("tok", "acme", created.id),
      listOrganizationRiceRevisions("tok", "acme", created.id),
    ]);
    expect(stored.status).toBe("finalized");
    expect(history.items.map((revision) => revision.changeKind)).toEqual([
      "proposal_created",
      "draft_updated",
      "scores_updated",
      "finalized",
    ]);
  });
});
