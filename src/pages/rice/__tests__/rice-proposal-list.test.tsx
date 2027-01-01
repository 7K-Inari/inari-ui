import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { riceProposal } from "@/mocks/fixtures/rice";
import { OrganizationRiceProposalListPage, PlatformRiceProposalListPage } from "@/pages/rice/rice-proposal-list";
import { mockServer } from "@/mocks/server";

let canDraft = true;
vi.mock("@/tenant/tenant-context", () => ({ useTenant: () => ({ tenant: "acme" }) }));
vi.mock("@/auth/auth-context", () => ({ useAuth: () => ({ token: "token" }) }));
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => ({
    canCreateOrganizations: true,
    resolution: "ready",
    tenants: { acme: { canViewAdoption: true, canDraftRice: canDraft, canManageRice: true } },
    retryPermissions: vi.fn(),
  }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());
beforeEach(() => { canDraft = true; });

function HistoryBackButton() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate(-1)}>History back</button>;
}

describe("RICE proposal lists", () => {
  it("renders proposals, server scores, immutable status, and a draft-aware create link", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", () => HttpResponse.json({
      items: [riceProposal(), riceProposal({ status: "finalized" })],
    })));
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByRole("heading", { name: "RICE proposals" })).toBeInTheDocument();
    expect(await screen.findAllByText("64")).toHaveLength(2);
    expect(screen.getByText("finalized")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New proposal" })).toHaveAttribute("href", "/acme/rice-proposals/new");
    expect(screen.getAllByRole("link", { name: "Reduce deployment lead time" })[0]).toHaveAttribute(
      "href",
      `/acme/rice-proposals/${riceProposal().id}`,
    );
  });

  it("hides creation when the organization lacks draft capability", async () => {
    canDraft = false;
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", () => HttpResponse.json({ items: [] })));
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByText(/No RICE proposals/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "New proposal" })).not.toBeInTheDocument();
  });

  it("walks cursors and resets history when status changes", async () => {
    const cursors: Array<string | null> = [];
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", ({ request }) => {
      const url = new URL(request.url);
      cursors.push(url.searchParams.get("cursor"));
      if (url.searchParams.get("status") === "finalized") {
        return HttpResponse.json({ items: [riceProposal({ status: "finalized" })] });
      }
      if (url.searchParams.get("cursor") === "page-2") {
        return HttpResponse.json({ items: [riceProposal({ revision: 2 })] });
      }
      return HttpResponse.json({ items: [riceProposal()], nextCursor: "page-2" });
    }));
    const user = userEvent.setup();
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByText("Page 1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByText("Page 1")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Status"), "finalized");
    await waitFor(() => expect(cursors[cursors.length - 1]).toBeNull());
    expect(screen.queryByText("Page 2")).not.toBeInTheDocument();
  });

  it("never offers the previous filter cursor while its replacement page is pending", async () => {
    let releaseFinalized!: () => void;
    const finalizedPending = new Promise<void>((resolve) => { releaseFinalized = resolve; });
    const requests: Array<{ status: string | null; cursor: string | null }> = [];
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", async ({ request }) => {
      const url = new URL(request.url);
      const status = url.searchParams.get("status");
      requests.push({ status, cursor: url.searchParams.get("cursor") });
      if (status === "finalized") await finalizedPending;
      return HttpResponse.json({
        items: [riceProposal({ status: status === "finalized" ? "finalized" : "draft" })],
        nextCursor: status === "finalized" ? null : "draft-page-2",
      });
    }));
    const user = userEvent.setup();
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByText("Page 1")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Status"), "finalized");
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    await act(async () => { releaseFinalized(); });
    expect(await screen.findByText("finalized")).toBeInTheDocument();
    expect(requests).toEqual([
      { status: null, cursor: null },
      { status: "finalized", cursor: null },
    ]);
  });

  it("validates and applies the platform exact organization UUID filter", async () => {
    const orgs: Array<string | null> = [];
    mockServer.use(http.get("*/api/v1/platform/rice-proposals", ({ request }) => {
      const org = new URL(request.url).searchParams.get("org");
      orgs.push(org);
      return HttpResponse.json({ items: [riceProposal({ platform: true })] });
    }));
    const user = userEvent.setup();
    render(<MemoryRouter><PlatformRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByRole("heading", { name: "Instance RICE administration" })).toBeInTheDocument();
    const input = screen.getByLabelText("Organization ID (UUID)");
    await user.type(input, "not-a-uuid");
    await user.click(screen.getByRole("button", { name: "Apply organization filter" }));
    expect(screen.getByRole("alert")).toHaveTextContent("valid organization UUID");
    expect(orgs).toEqual([null]);

    await user.clear(input);
    await user.type(input, "018f2b6e-42f4-8abc-9def-1234567890ab");
    await user.click(screen.getByRole("button", { name: "Apply organization filter" }));
    await waitFor(() => expect(orgs.at(-1)).toBe("018f2b6e-42f4-8abc-9def-1234567890ab"));
    expect(screen.getByRole("link", { name: "New instance proposal" })).toHaveAttribute("href", "/platform/rice-proposals/new");
  });

  it("synchronizes the organization input when browser history restores a filter", async () => {
    const first = "018f2b6e-42f4-8abc-9def-1234567890ab";
    const second = "118f2b6e-42f4-8abc-9def-1234567890ab";
    const organizations: Array<string | null> = [];
    mockServer.use(http.get("*/api/v1/platform/rice-proposals", ({ request }) => {
      const organization = new URL(request.url).searchParams.get("org");
      organizations.push(organization);
      return HttpResponse.json({ items: [] });
    }));
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/platform/rice-proposals"]}>
        <PlatformRiceProposalListPage />
        <HistoryBackButton />
      </MemoryRouter>,
    );
    const input = screen.getByLabelText("Organization ID (UUID)");
    await waitFor(() => expect(organizations).toEqual([null]));
    await user.type(input, first);
    await user.click(screen.getByRole("button", { name: "Apply organization filter" }));
    await waitFor(() => expect(organizations).toEqual([null, first]));
    await user.clear(input);
    await user.type(input, second);
    await user.click(screen.getByRole("button", { name: "Apply organization filter" }));
    await waitFor(() => expect(organizations).toEqual([null, first, second]));

    await user.click(screen.getByRole("button", { name: "History back" }));
    await waitFor(() => expect(input).toHaveValue(first));
    await waitFor(() => expect(organizations.at(-1)).toBe(first));
  });

  it("resets a rejected cursor to a valid first page instead of reusing it", async () => {
    const cursors: Array<string | null> = [];
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", ({ request }) => {
      const cursor = new URL(request.url).searchParams.get("cursor");
      cursors.push(cursor);
      if (cursor === "rejected") {
        return HttpResponse.json({ detail: "invalid proposal list query" }, { status: 400 });
      }
      return HttpResponse.json({ items: [riceProposal()], nextCursor: "rejected" });
    }));
    const user = userEvent.setup();
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByText("Page 1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("invalid proposal list query");
    await user.click(screen.getByRole("button", { name: "Reset to first page" }));
    expect(await screen.findByText("Page 1")).toBeInTheDocument();
    expect(cursors).toEqual([null, "rejected", null]);
  });

  it("maps forbidden and hard failures without displaying cached rows", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", () =>
      HttpResponse.json({ detail: "analytics.read denied" }, { status: 403 }),
    ));
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByRole("alert")).toHaveTextContent("RICE request forbidden");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
