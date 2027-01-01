import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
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

describe("RICE proposal lists", () => {
  it("renders proposals, server scores, immutable status, and a draft-aware create link", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", () => HttpResponse.json({
      items: [riceProposal(), riceProposal({ status: "finalized" })],
    })));
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByRole("heading", { name: "RICE proposals" })).toBeInTheDocument();
    expect(screen.getAllByText("64").length).toBe(2);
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

  it("maps forbidden and hard failures without displaying cached rows", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/rice-proposals", () =>
      HttpResponse.json({ detail: "analytics.read denied" }, { status: 403 }),
    ));
    render(<MemoryRouter><OrganizationRiceProposalListPage /></MemoryRouter>);
    expect(await screen.findByRole("alert")).toHaveTextContent("RICE request forbidden");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
