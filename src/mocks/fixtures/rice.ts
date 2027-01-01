import type { components } from "@/api/__generated__/schema";

export type RiceProposalFixture = components["schemas"]["Proposal"];
export type RiceRevisionFixture = components["schemas"]["Revision"];

const ORG_ID = "018f2b6e-42f4-8abc-9def-1234567890ab";
const PROPOSAL_ID = "028f2b6e-42f4-8abc-9def-1234567890ab";

export function reachSnapshot(
  population = "active_users",
  window = "30d",
): components["schemas"]["ReachSnapshot"] {
  return {
    population,
    ownerScope: "organization",
    orgId: ORG_ID,
    window,
    windowStart: "2026-12-01T00:00:00Z",
    windowEnd: "2027-01-01T00:00:00Z",
    value: 50,
    sourceQueryVersion: "reach.org.active_users.v1",
    aggregateAsOf: "2027-01-01T00:00:00Z",
    evaluatedAt: "2027-01-01T00:01:00Z",
    ruleVersion: "adoption-rules-v1",
  };
}

export function riceProposal(options: {
  status?: "draft" | "finalized";
  revision?: number;
  complete?: boolean;
  platform?: boolean;
} = {}): RiceProposalFixture {
  const status = options.status ?? "draft";
  const revision = options.revision ?? (status === "finalized" ? 5 : 4);
  const complete = options.complete ?? true;
  const platform = options.platform ?? false;
  const changeKind = status === "finalized" ? "finalized" : complete ? "scores_updated" : "proposal_created";
  const head: RiceRevisionFixture = {
    revision,
    title: "Reduce deployment lead time",
    description: "Target the reviewed deployment workflow without changing production evidence.",
    status,
    reach: reachSnapshot(),
    impact: complete ? 2 : undefined,
    confidence: complete ? 80 : undefined,
    effort: complete ? 1.25 : undefined,
    score: complete ? 64 : undefined,
    changeKind,
    createdAt: `2027-01-01T00:0${Math.min(revision, 9)}:00Z`,
  };
  return {
    id: platform ? "038f2b6e-42f4-8abc-9def-1234567890ab" : PROPOSAL_ID,
    ownerScope: platform ? "instance" : "organization",
    orgId: platform ? undefined : ORG_ID,
    title: head.title,
    description: head.description,
    status,
    currentRevision: revision,
    createdAt: "2027-01-01T00:00:00Z",
    updatedAt: head.createdAt,
    head,
  };
}

export function riceRevision(
  proposal: RiceProposalFixture,
  revision: number,
): RiceRevisionFixture {
  return {
    ...proposal.head,
    revision,
    status: proposal.status === "finalized" && revision === proposal.currentRevision ? "finalized" : "draft",
    changeKind: revision === 1
      ? "proposal_created"
      : proposal.status === "finalized" && revision === proposal.currentRevision
        ? "finalized"
        : revision % 3 === 0
          ? "reach_refreshed"
          : revision % 2 === 0
            ? "scores_updated"
            : "draft_updated",
    createdAt: `2027-01-01T00:${String(Math.min(revision, 59)).padStart(2, "0")}:00Z`,
    reach: reachSnapshot(
      revision % 2 === 0 ? "active_users" : "active_organizations",
      revision % 2 === 0 ? "30d" : "7d",
    ),
  };
}

export interface RiceMockRecord {
  proposal: RiceProposalFixture;
  revisions: RiceRevisionFixture[];
}

export function seedRiceRecord(proposal: RiceProposalFixture): RiceMockRecord {
  return {
    proposal,
    revisions: Array.from({ length: proposal.currentRevision }, (_, index) => riceRevision(proposal, index + 1)),
  };
}

export function appendRiceRevision(
  record: RiceMockRecord,
  changeKind: string,
  mutate: (head: RiceRevisionFixture) => void,
): RiceProposalFixture {
  const current = record.proposal;
  const now = new Date().toISOString();
  const head: RiceRevisionFixture = {
    ...current.head,
    reach: current.head.reach ? { ...current.head.reach } : undefined,
    revision: current.currentRevision + 1,
    changeKind,
    createdAt: now,
  };
  mutate(head);
  record.proposal = {
    ...current,
    title: head.title,
    description: head.description,
    status: head.status,
    currentRevision: head.revision,
    updatedAt: now,
    head,
  };
  record.revisions.push(head);
  return record.proposal;
}

export function riceRevisionPage(proposal: RiceProposalFixture, after = 0, limit = 50) {
  const items = Array.from(
    { length: proposal.currentRevision - after },
    (_, index) => riceRevision(proposal, after + index + 1),
  );
  const page = items.slice(0, limit);
  return {
    items: page,
    nextCursor: after + page.length < proposal.currentRevision
      ? String(after + page.length)
      : null,
  };
}
