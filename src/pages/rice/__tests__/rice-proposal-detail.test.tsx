import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { riceProposal, riceRevisionPage, type RiceProposalFixture } from "@/mocks/fixtures/rice";
import { OrganizationRiceProposalDetailPage, PlatformRiceProposalDetailPage } from "@/pages/rice/rice-proposal-detail";
import { mockServer } from "@/mocks/server";

let canDraft = true;
let canManage = true;
vi.mock("@/tenant/tenant-context", () => ({ useTenant: () => ({ tenant: "acme" }) }));
vi.mock("@/auth/auth-context", () => ({ useAuth: () => ({ token: "token" }) }));
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => ({
    canCreateOrganizations: true,
    resolution: "ready",
    tenants: { acme: { canViewAdoption: true, canDraftRice: canDraft, canManageRice: canManage } },
    retryPermissions: vi.fn(),
  }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());
beforeEach(() => {
  canDraft = true;
  canManage = true;
});

function installRead(getProposal: () => RiceProposalFixture, platform = false) {
  const base = platform
    ? "*/api/v1/platform/rice-proposals/:id"
    : "*/api/v1/tenants/acme/rice-proposals/:id";
  mockServer.use(
    http.get(base, () => HttpResponse.json(getProposal())),
    http.get(`${base}/revisions`, ({ request }) => {
      const url = new URL(request.url);
      const after = Number(url.searchParams.get("after") ?? "0");
      const limit = Number(url.searchParams.get("limit") ?? "50");
      return HttpResponse.json(riceRevisionPage(getProposal(), after, limit));
    }),
  );
}

function renderOrganization(id = riceProposal().id) {
  return render(
    <MemoryRouter initialEntries={[`/acme/rice-proposals/${id}`]}>
      <Routes>
        <Route path="/acme/rice-proposals/:proposalId" element={<OrganizationRiceProposalDetailPage />} />
        <Route path="/acme/rice-proposals" element={<h1>Proposal list</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderPlatform(id = riceProposal({ platform: true }).id) {
  return render(
    <MemoryRouter initialEntries={[`/platform/rice-proposals/${id}`]}>
      <Routes>
        <Route path="/platform/rice-proposals/:proposalId" element={<PlatformRiceProposalDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RICE proposal detail", () => {
  it("shows the current head, complete Reach provenance, server score, and actor-free immutable history", async () => {
    const proposal = riceProposal();
    installRead(() => proposal);
    renderOrganization(proposal.id);
    expect(await screen.findByRole("heading", { name: proposal.title })).toBeInTheDocument();
    expect(screen.getAllByText("reach.org.active_users.v1").length).toBeGreaterThan(0);
    expect(screen.getAllByText("adoption-rules-v1").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2027-01-01T00:01:00.000Z").length).toBeGreaterThan(0);
    expect(document.body).toHaveTextContent("Server score: 64");
    expect(await screen.findByTestId("revision-1")).toHaveTextContent("proposal_created");
    expect(screen.getByTestId(`revision-${proposal.currentRevision}`)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("actorSubject");
    expect(document.body).not.toHaveTextContent("activityTimeline");
  });

  it("edits metadata with expectedRevision and renders the returned head", async () => {
    let current = riceProposal();
    let body: unknown;
    installRead(() => current);
    mockServer.use(http.patch("*/api/v1/tenants/acme/rice-proposals/:id", async ({ request }) => {
      body = await request.json();
      const updated = riceProposal({ revision: 5 });
      updated.title = "Updated proposal";
      updated.head.title = updated.title;
      updated.head.changeKind = "draft_updated";
      current = updated;
      return HttpResponse.json(updated);
    }));
    const user = userEvent.setup();
    renderOrganization();
    const title = await screen.findByLabelText("Proposal title");
    await user.clear(title);
    await user.type(title, "Updated proposal");
    await user.click(screen.getByRole("button", { name: "Save metadata" }));
    expect(body).toEqual({
      title: "Updated proposal",
      description: current.description,
      expectedRevision: 4,
    });
    expect(await screen.findByRole("heading", { name: "Updated proposal" })).toBeInTheDocument();
    expect(screen.getByText("Proposal updated; revision 5 recorded.")).toBeInTheDocument();
  });

  it("disables every mutation form while a CAS request is pending", async () => {
    let releasePatch!: () => void;
    const patchPending = new Promise<void>((resolve) => { releasePatch = resolve; });
    let patchCalls = 0;
    let scoreCalls = 0;
    const proposal = riceProposal();
    installRead(() => proposal);
    mockServer.use(
      http.patch("*/api/v1/tenants/acme/rice-proposals/:id", async () => {
        patchCalls += 1;
        await patchPending;
        return HttpResponse.json(riceProposal({ revision: 5 }));
      }),
      http.put("*/api/v1/tenants/acme/rice-proposals/:id/scores", () => {
        scoreCalls += 1;
        return HttpResponse.json(riceProposal({ revision: 5 }));
      }),
    );
    const user = userEvent.setup();
    renderOrganization(proposal.id);
    await user.click(await screen.findByRole("button", { name: "Save metadata" }));
    await waitFor(() => expect(patchCalls).toBe(1));

    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    expect(screen.getByLabelText("Reach population")).toBeDisabled();
    expect(screen.getByLabelText("Confidence")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save scores" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Finalize proposal" })).toBeDisabled();
    expect(scoreCalls).toBe(0);

    await act(async () => { releasePatch(); });
    expect(await screen.findByText("Proposal updated; revision 5 recorded.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save scores" })).toBeEnabled();
    expect(patchCalls).toBe(1);
    expect(scoreCalls).toBe(0);
  });

  it("preserves local edits during conflict review and never retries blindly", async () => {
    let current = riceProposal();
    const calls: Array<{ expectedRevision?: number; title?: string }> = [];
    installRead(() => current);
    mockServer.use(http.patch("*/api/v1/tenants/acme/rice-proposals/:id", async ({ request }) => {
      const body = await request.json() as { expectedRevision: number; title: string };
      calls.push(body);
      if (calls.length === 1) {
        current = riceProposal({ revision: 5 });
        current.title = "Other writer revision";
        current.head.title = current.title;
        return HttpResponse.json({ detail: "rice: revision conflict; current revision is 5" }, { status: 409 });
      }
      const accepted = riceProposal({ revision: 6 });
      accepted.title = body.title;
      accepted.head.title = body.title;
      current = accepted;
      return HttpResponse.json(accepted);
    }));
    const user = userEvent.setup();
    renderOrganization();
    const title = await screen.findByLabelText("Proposal title");
    await user.clear(title);
    await user.type(title, "My local edit");
    await user.click(screen.getByRole("button", { name: "Save metadata" }));
    expect(await screen.findByText(/Revision conflict:/)).toHaveTextContent("revision conflict");
    expect(calls).toHaveLength(1);
    expect(title).toHaveValue("My local edit");
    expect(screen.getByRole("button", { name: "Save metadata" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Review latest revision" }));
    const latest = await screen.findByRole("region", { name: "Latest server revision" });
    expect(latest).toHaveTextContent("Other writer revision");
    expect(latest).toHaveTextContent("5");
    expect(title).toHaveValue("My local edit");
    expect(calls).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Save metadata" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toMatchObject({ expectedRevision: 5, title: "My local edit" });
    expect(await screen.findByRole("heading", { name: "My local edit" })).toBeInTheDocument();
  });

  it("keeps the existing Reach snapshot when refresh is unavailable", async () => {
    const proposal = riceProposal();
    installRead(() => proposal);
    mockServer.use(http.put("*/api/v1/tenants/acme/rice-proposals/:id/reach", () =>
      HttpResponse.json({ detail: "Reach aggregate is unavailable" }, { status: 503 }),
    ));
    const user = userEvent.setup();
    renderOrganization();
    await user.selectOptions(await screen.findByLabelText("Reach population"), "active_organizations");
    await user.selectOptions(screen.getByLabelText("Reach window"), "7d");
    await user.click(screen.getByRole("button", { name: "Refresh Reach" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Reach aggregate is unavailable");
    expect(screen.getAllByText("reach.org.active_users.v1").length).toBeGreaterThan(0);
    expect(screen.getAllByText("adoption-rules-v1").length).toBeGreaterThan(0);
    expect(screen.queryByText("Proposal updated", { exact: false })).not.toBeInTheDocument();
  });

  it("validates scores without a request and submits valid values with CAS", async () => {
    const proposal = riceProposal();
    const bodies: unknown[] = [];
    installRead(() => proposal);
    mockServer.use(http.put("*/api/v1/tenants/acme/rice-proposals/:id/scores", async ({ request }) => {
      const body = await request.json();
      bodies.push(body);
      const updated = riceProposal({ revision: 5 });
      updated.head.score = 32;
      return HttpResponse.json(updated);
    }));
    const user = userEvent.setup();
    renderOrganization();
    const confidence = await screen.findByLabelText("Confidence");
    await user.clear(confidence);
    await user.type(confidence, "101");
    await user.click(screen.getByRole("button", { name: "Save scores" }));
    expect(screen.getByRole("alert")).toHaveTextContent("integer from 0 to 100");
    expect(bodies).toHaveLength(0);

    await user.clear(confidence);
    await user.type(confidence, "75");
    await user.click(screen.getByRole("button", { name: "Save scores" }));
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ impact: 2, confidence: 75, effort: 1.25, expectedRevision: 4 });
    await waitFor(() => expect(document.body).toHaveTextContent("Server score: 32"));
  });

  it("enforces role-appropriate draft and finalize controls", async () => {
    canManage = false;
    const proposal = riceProposal();
    installRead(() => proposal);
    renderOrganization();
    expect(await screen.findByRole("button", { name: "Refresh Reach" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save scores" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Finalize proposal" })).not.toBeInTheDocument();
  });

  it("keeps finalized history readable with no edit, reopen, delete, or finalize controls", async () => {
    const proposal = riceProposal({ status: "finalized" });
    installRead(() => proposal);
    renderOrganization(proposal.id);
    expect(await screen.findByText(/Finalized proposals are immutable/)).toBeInTheDocument();
    for (const name of ["Save metadata", "Refresh Reach", "Save scores", "Finalize proposal", "Delete", "Reopen"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(await screen.findByTestId(`revision-${proposal.currentRevision}`)).toHaveTextContent("finalized");
  });

  it("surfaces incomplete finalization without a fake finalized revision", async () => {
    const proposal = riceProposal({ complete: false, revision: 1 });
    installRead(() => proposal);
    mockServer.use(http.post("*/api/v1/tenants/acme/rice-proposals/:id/finalize", () =>
      HttpResponse.json({ detail: "Reach and all manual scores are required" }, { status: 422 }),
    ));
    const user = userEvent.setup();
    renderOrganization(proposal.id);
    await user.click(await screen.findByRole("button", { name: "Finalize proposal" }));
    expect(screen.getByRole("dialog", { name: "Finalize proposal?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Finalize permanently" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Reach and all manual scores are required");
    expect(screen.queryByText("Finalized proposals are immutable", { exact: false })).not.toBeInTheDocument();
  });

  it("uses numeric after cursors for revision history pages", async () => {
    const proposal = riceProposal({ revision: 51 });
    const after: string[] = [];
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals/:id", () => HttpResponse.json(proposal)));
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals/:id/revisions", ({ request }) => {
      const value = new URL(request.url).searchParams.get("after") ?? "0";
      after.push(value);
      return HttpResponse.json(riceRevisionPage(proposal, Number(value), 50));
    }));
    const user = userEvent.setup();
    renderOrganization(proposal.id);
    expect(await screen.findByTestId("revision-1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByTestId("revision-51")).toBeInTheDocument();
    expect(after).toContain("50");
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByTestId("revision-1")).toBeInTheDocument();
  });

  it("rejects a malformed revision cursor without requesting NaN and resets cleanly", async () => {
    const proposal = riceProposal();
    const after: Array<string | null> = [];
    mockServer.use(
      http.get("*/api/v1/tenants/acme/rice-proposals/:id", () => HttpResponse.json(proposal)),
      http.get("*/api/v1/tenants/acme/rice-proposals/:id/revisions", ({ request }) => {
        const value = new URL(request.url).searchParams.get("after");
        after.push(value);
        return HttpResponse.json({
          ...riceRevisionPage(proposal, 0, 50),
          nextCursor: after.length === 1 ? "not-a-number" : null,
        });
      }),
    );
    const user = userEvent.setup();
    renderOrganization(proposal.id);
    expect(await screen.findByTestId("revision-1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid revision cursor");
    expect(after).toEqual([null]);
    expect(screen.queryByTestId("revision-1")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset to first page" }));
    expect(await screen.findByTestId("revision-1")).toBeInTheDocument();
    expect(after).toEqual([null, null]);
  });

  it("withholds the previous proposal while an explicit reload is pending", async () => {
    const proposal = riceProposal();
    let releaseReload!: () => void;
    const reloadPending = new Promise<void>((resolve) => { releaseReload = resolve; });
    let reads = 0;
    mockServer.use(
      http.get("*/api/v1/tenants/acme/rice-proposals/:id", async () => {
        reads += 1;
        if (reads > 1) await reloadPending;
        return HttpResponse.json(proposal);
      }),
      http.get("*/api/v1/tenants/acme/rice-proposals/:id/revisions", () =>
        HttpResponse.json(riceRevisionPage(proposal, 0, 50))),
    );
    const user = userEvent.setup();
    renderOrganization(proposal.id);
    expect(await screen.findByRole("heading", { name: proposal.title })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reload proposal" }));
    await waitFor(() => expect(reads).toBe(2));
    expect(screen.queryByRole("heading", { name: proposal.title })).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading RICE proposal…" })).toBeInTheDocument();
    await act(async () => { releaseReload(); });
    expect(await screen.findByRole("heading", { name: proposal.title })).toBeInTheDocument();
  });

  it("removes protected proposal data and controls when a reload becomes forbidden", async () => {
    const proposal = riceProposal();
    let denied = false;
    installRead(() => proposal);
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals/:id", () => denied
      ? HttpResponse.json({ detail: "analytics.read denied" }, { status: 403 })
      : HttpResponse.json(proposal)));
    const user = userEvent.setup();
    renderOrganization(proposal.id);
    expect(await screen.findByRole("heading", { name: proposal.title })).toBeInTheDocument();
    denied = true;
    await user.click(screen.getByRole("button", { name: "Reload proposal" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load RICE proposal: analytics.read denied");
    expect(screen.queryByRole("heading", { name: proposal.title })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Proposal title")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Immutable revision history")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save metadata" })).not.toBeInTheDocument();
  });

  it("removes protected data when conflict review becomes forbidden", async () => {
    let serverProposal = riceProposal();
    let denyReview = false;
    let holdRetry = false;
    let retryReads = 0;
    let releaseRetry!: () => void;
    const retryPending = new Promise<void>((resolve) => { releaseRetry = resolve; });
    installRead(() => serverProposal);
    mockServer.use(
      http.get("*/api/v1/tenants/acme/rice-proposals/:id", async () => {
        if (denyReview) return HttpResponse.json({ detail: "analytics.read denied" }, { status: 403 });
        if (holdRetry) {
          retryReads += 1;
          await retryPending;
        }
        return HttpResponse.json(serverProposal);
      }),
      http.patch("*/api/v1/tenants/acme/rice-proposals/:id", () => {
        serverProposal = riceProposal({ revision: 5 });
        return HttpResponse.json({ detail: "rice: revision conflict; current revision is 5" }, { status: 409 });
      }),
    );
    const user = userEvent.setup();
    renderOrganization(serverProposal.id);
    await user.click(await screen.findByRole("button", { name: "Save metadata" }));
    expect(await screen.findByText(/Revision conflict:/)).toBeInTheDocument();
    denyReview = true;
    await user.click(screen.getByRole("button", { name: "Review latest revision" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load RICE proposal: analytics.read denied");
    expect(screen.queryByRole("heading", { name: "Reduce deployment lead time" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Proposal title")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Immutable revision history" })).not.toBeInTheDocument();

    denyReview = false;
    holdRetry = true;
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(retryReads).toBe(1));
    expect(screen.queryByRole("heading", { name: "Reduce deployment lead time" })).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading RICE proposal…" })).toBeInTheDocument();
    await act(async () => { releaseRetry(); });
    expect(await screen.findByRole("heading", { name: "Reduce deployment lead time" })).toBeInTheDocument();
  });

  it("replaces a previously loaded proposal with the scoped state after a 404 reload", async () => {
    const proposal = riceProposal();
    let missing = false;
    installRead(() => proposal);
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals/:id", () => missing
      ? HttpResponse.json({ detail: "RICE proposal not found" }, { status: 404 })
      : HttpResponse.json(proposal)));
    const user = userEvent.setup();
    renderOrganization(proposal.id);
    expect(await screen.findByRole("heading", { name: proposal.title })).toBeInTheDocument();
    missing = true;
    await user.click(screen.getByRole("button", { name: "Reload proposal" }));

    expect(await screen.findByRole("heading", { name: "RICE proposal not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to RICE proposals" })).toHaveAttribute("href", "/acme/rice-proposals");
    expect(screen.queryByLabelText("Proposal title")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Immutable revision history" })).not.toBeInTheDocument();
  });

  it("shows not found with a scoped return link", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals/:id", () =>
      HttpResponse.json({ detail: "RICE proposal not found" }, { status: 404 }),
    ));
    renderOrganization();
    expect(await screen.findByRole("heading", { name: "RICE proposal not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to RICE proposals" })).toHaveAttribute("href", "/acme/rice-proposals");
  });

  it("uses exact platform item and history routes for instance administration", async () => {
    const proposal = riceProposal({ platform: true });
    installRead(() => proposal, true);
    renderPlatform(proposal.id);
    expect(await screen.findByRole("heading", { name: proposal.title })).toBeInTheDocument();
    expect(screen.getByText("instance", { selector: ".badge" })).toBeInTheDocument();
    expect(await screen.findByTestId("revision-1")).toBeInTheDocument();
  });
});
