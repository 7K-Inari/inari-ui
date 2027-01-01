import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { riceProposal } from "@/mocks/fixtures/rice";
import { OrganizationRiceProposalCreatePage, PlatformRiceProposalCreatePage } from "@/pages/rice/rice-proposal-form";
import { mockServer } from "@/mocks/server";

let tenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({ useTenant: () => ({ tenant }) }));
vi.mock("@/auth/auth-context", () => ({ useAuth: () => ({ token: "token" }) }));
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => ({
    canCreateOrganizations: true,
    resolution: "ready",
    tenants: {
      acme: { canViewAdoption: true, canDraftRice: true, canManageRice: false },
      globex: { canViewAdoption: true, canDraftRice: true, canManageRice: false },
    },
    retryPermissions: vi.fn(),
  }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());
beforeEach(() => { tenant = "acme"; });

function SwitchToGlobex() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => { tenant = "globex"; navigate("/globex/rice-proposals/new"); }}>Switch to Globex</button>;
}

function renderOrganization() {
  return render(
    <MemoryRouter initialEntries={["/acme/rice-proposals/new"]}>
      <Routes>
        <Route path="/acme/rice-proposals/new" element={<OrganizationRiceProposalCreatePage />} />
        <Route path="/acme/rice-proposals/:proposalId" element={<h1>Created proposal detail</h1>} />
        <Route path="/acme/rice-proposals" element={<h1>Proposal list</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillValidForm() {
  renderOrganization();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Title"), "Reduce deployment lead time");
  await user.type(screen.getByLabelText("Description"), "Reviewed workflow");
  await user.selectOptions(screen.getByLabelText("Reach population"), "active_users");
  await user.selectOptions(screen.getByLabelText("Reach window"), "30d");
  return user;
}

describe("RICE proposal creation", () => {
  it("creates an organization draft with typed Reach and navigates to its returned ID", async () => {
    let body: unknown;
    mockServer.use(http.post("*/api/v1/tenants/acme/rice-proposals", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json(riceProposal(), { status: 201 });
    }));
    const user = await fillValidForm();
    await user.click(screen.getByRole("button", { name: "Create proposal" }));
    expect(await screen.findByRole("heading", { name: "Created proposal detail" })).toBeInTheDocument();
    expect(body).toEqual({
      title: "Reduce deployment lead time",
      description: "Reviewed workflow",
      population: "active_users",
      window: "30d",
    });
  });

  it("rejects invalid metadata without an API request and focuses the first invalid field", async () => {
    let calls = 0;
    mockServer.use(http.post("*/api/v1/tenants/acme/rice-proposals", () => {
      calls += 1;
      return HttpResponse.json(riceProposal(), { status: 201 });
    }));
    const user = userEvent.setup();
    renderOrganization();
    await user.click(screen.getByRole("button", { name: "Create proposal" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Title is required/);
    expect(screen.getByLabelText("Title")).toHaveFocus();
    expect(calls).toBe(0);
  });

  it("preserves input and shows Reach unavailable without creating a local record", async () => {
    mockServer.use(http.post("*/api/v1/tenants/acme/rice-proposals", () =>
      HttpResponse.json({ detail: "Reach aggregate is unavailable" }, { status: 503 }),
    ));
    const user = await fillValidForm();
    await user.click(screen.getByRole("button", { name: "Create proposal" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Reach aggregate is unavailable");
    expect(screen.getByLabelText("Title")).toHaveValue("Reduce deployment lead time");
    expect(screen.queryByRole("heading", { name: "Created proposal detail" })).not.toBeInTheDocument();
  });

  it("prevents duplicate submissions while creation is pending", async () => {
    let resolveRequest!: (response: Response) => void;
    let calls = 0;
    mockServer.use(http.post("*/api/v1/tenants/acme/rice-proposals", async () => {
      calls += 1;
      return new Promise<Response>((resolve) => { resolveRequest = resolve; });
    }));
    const user = await fillValidForm();
    const submit = screen.getByRole("button", { name: "Create proposal" });
    await user.click(submit);
    await waitFor(() => expect(screen.getByRole("button", { name: "Creating…" })).toBeDisabled());
    await user.click(screen.getByRole("button", { name: "Creating…" }));
    expect(calls).toBe(1);
    resolveRequest(HttpResponse.json(riceProposal(), { status: 201 }));
    await screen.findByRole("heading", { name: "Created proposal detail" });
  });

  it("preserves the form when the network fails before a response", async () => {
    mockServer.use(http.post("*/api/v1/tenants/acme/rice-proposals", () => HttpResponse.error()));
    const user = await fillValidForm();
    await user.click(screen.getByRole("button", { name: "Create proposal" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Network error: control plane unreachable");
    expect(screen.getByLabelText("Title")).toHaveValue("Reduce deployment lead time");
    expect(screen.queryByRole("heading", { name: "Created proposal detail" })).not.toBeInTheDocument();
  });

  it("does not carry unsaved creation data into another organization", async () => {
    const view = render(<MemoryRouter><OrganizationRiceProposalCreatePage /></MemoryRouter>);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Title"), "Acme-only draft");
    await user.type(screen.getByLabelText("Description"), "Must not cross owner scope");
    await user.selectOptions(screen.getByLabelText("Reach population"), "active_organizations");
    await user.selectOptions(screen.getByLabelText("Reach window"), "30d");

    tenant = "globex";
    view.rerender(<MemoryRouter><OrganizationRiceProposalCreatePage /></MemoryRouter>);
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(screen.getByLabelText("Description")).toHaveValue("");
    expect(screen.getByLabelText("Reach population")).toHaveValue("active_users");
    expect(screen.getByLabelText("Reach window")).toHaveValue("24h");
  });

  it("ignores a delayed create completion after the organization changes", async () => {
    let resolveRequest!: (response: Response) => void;
    let calls = 0;
    mockServer.use(http.post("*/api/v1/tenants/acme/rice-proposals", () => {
      calls += 1;
      return new Promise<Response>((resolve) => { resolveRequest = resolve; });
    }));
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/acme/rice-proposals/new"]}>
        <Routes>
          <Route path="/acme/rice-proposals/new" element={<><OrganizationRiceProposalCreatePage /><SwitchToGlobex /></>} />
          <Route path="/globex/rice-proposals/new" element={<><OrganizationRiceProposalCreatePage /><SwitchToGlobex /></>} />
          <Route path="/acme/rice-proposals/:proposalId" element={<h1>Stale Acme proposal detail</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Title"), "Acme request");
    await user.click(screen.getByRole("button", { name: "Create proposal" }));
    await waitFor(() => expect(calls).toBe(1));
    await user.click(screen.getByRole("button", { name: "Switch to Globex" }));
    expect(screen.getByLabelText("Title")).toHaveValue("");

    await act(async () => { resolveRequest(HttpResponse.json(riceProposal(), { status: 201 })); });
    expect(screen.queryByRole("heading", { name: "Stale Acme proposal detail" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "New RICE proposal" })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("");
  });

  it("uses the platform collection for a new instance proposal", async () => {
    let called = false;
    mockServer.use(http.post("*/api/v1/platform/rice-proposals", async ({ request }) => {
      called = true;
      expect(await request.json()).toMatchObject({ population: "active_users", window: "24h" });
      return HttpResponse.json(riceProposal({ platform: true }), { status: 201 });
    }));
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/platform/rice-proposals/new"]}>
        <Routes>
          <Route path="/platform/rice-proposals/new" element={<PlatformRiceProposalCreatePage />} />
          <Route path="/platform/rice-proposals/:proposalId" element={<h1>Instance proposal detail</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Title"), "Instance improvement");
    await user.click(screen.getByRole("button", { name: "Create proposal" }));
    expect(await screen.findByRole("heading", { name: "Instance proposal detail" })).toBeInTheDocument();
    expect(called).toBe(true);
  });
});
