import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { OrganizationDoraPage, PlatformDoraPage } from "@/pages/adoption/dora-page";
import { unknownDora } from "@/mocks/fixtures/adoption";
import { mockServer } from "@/mocks/server";

let tenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({ useTenant: () => ({ tenant }) }));
vi.mock("@/auth/auth-context", () => ({ useAuth: () => ({ token: "token" }) }));
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => ({
    canCreateOrganizations: true,
    resolution: "ready",
    tenants: { acme: { canViewAdoption: true }, globex: { canViewAdoption: true } },
    retryPermissions: vi.fn(),
  }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());
beforeEach(() => { tenant = "acme"; });

function HistoryBackButton() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate(-1)}>History back</button>;
}

describe("DORA route pages", () => {
  it("loads the organization month and shows unknown/no_reviewed_result", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption/dora", ({ request }) => {
      expect(new URL(request.url).searchParams.get("month")).toBe("2026-12");
      return HttpResponse.json(unknownDora("2026-12"));
    }));
    render(<MemoryRouter initialEntries={["/acme/adoption/dora?month=2026-12"]}><OrganizationDoraPage /></MemoryRouter>);
    expect(await screen.findByRole("heading", { name: "Organization DORA" })).toBeInTheDocument();
    expect((await screen.findAllByText(/Unknown — no reviewed result/)).length).toBe(5);
  });

  it("validates a changed month before issuing a request", async () => {
    let calls = 0;
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption/dora", () => {
      calls += 1;
      return HttpResponse.json(unknownDora("2026-12"));
    }));
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={["/acme/adoption/dora?month=2026-12"]}><OrganizationDoraPage /></MemoryRouter>);
    await screen.findByText("Change lead time");
    const month = screen.getByLabelText("UTC month");
    await user.clear(month);
    await user.type(month, "2026-13");
    await user.click(screen.getByRole("button", { name: "Apply month" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid UTC month in YYYY-MM format");
    expect(calls).toBe(1);
  });

  it("withholds the previous organization result while its replacement is pending", async () => {
    let releaseGlobex!: () => void;
    const globexPending = new Promise<void>((resolve) => { releaseGlobex = resolve; });
    const organizations: string[] = [];
    mockServer.use(http.get("*/api/v1/tenants/:org/adoption/dora", async ({ params }) => {
      const organization = String(params.org);
      organizations.push(organization);
      if (organization === "globex") await globexPending;
      return HttpResponse.json(unknownDora("2026-12"));
    }));
    const view = render(<MemoryRouter initialEntries={["/acme/adoption/dora?month=2026-12"]}><OrganizationDoraPage /></MemoryRouter>);
    expect(await screen.findByText("2026-12", { selector: "dd" })).toBeInTheDocument();

    tenant = "globex";
    view.rerender(<MemoryRouter initialEntries={["/globex/adoption/dora?month=2026-12"]}><OrganizationDoraPage /></MemoryRouter>);
    await waitFor(() => expect(organizations).toContain("globex"));
    expect(screen.queryByText("2026-12", { selector: "dd" })).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading DORA results…" })).toBeInTheDocument();
    await act(async () => { releaseGlobex(); });
    expect(await screen.findByText("2026-12", { selector: "dd" })).toBeInTheDocument();
  });

  it("withholds the previous month result while its replacement is pending", async () => {
    let releaseNovember!: () => void;
    const novemberPending = new Promise<void>((resolve) => { releaseNovember = resolve; });
    const months: string[] = [];
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption/dora", async ({ request }) => {
      const month = new URL(request.url).searchParams.get("month") ?? "";
      months.push(month);
      if (month === "2026-11") await novemberPending;
      return HttpResponse.json(unknownDora(month));
    }));
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={["/acme/adoption/dora?month=2026-12"]}><OrganizationDoraPage /></MemoryRouter>);
    expect(await screen.findByText("2026-12", { selector: "dd" })).toBeInTheDocument();

    const input = screen.getByLabelText("UTC month");
    await user.clear(input);
    await user.type(input, "2026-11");
    await user.click(screen.getByRole("button", { name: "Apply month" }));
    await waitFor(() => expect(months).toContain("2026-11"));
    expect(screen.queryByText("2026-12", { selector: "dd" })).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Loading DORA results…" })).toBeInTheDocument();
    await act(async () => { releaseNovember(); });
    expect(await screen.findByText("2026-11", { selector: "dd" })).toBeInTheDocument();
  });

  it("clears a validation error when browser history restores a valid month", async () => {
    const months: string[] = [];
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption/dora", ({ request }) => {
      const month = new URL(request.url).searchParams.get("month") ?? "";
      months.push(month);
      return HttpResponse.json(unknownDora(month));
    }));
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/acme/adoption/dora?month=2026-12"]}>
        <OrganizationDoraPage />
        <HistoryBackButton />
      </MemoryRouter>,
    );
    expect(await screen.findByText("2026-12", { selector: "dd" })).toBeInTheDocument();
    const input = screen.getByLabelText("UTC month");
    await user.clear(input);
    await user.type(input, "2026-11");
    await user.click(screen.getByRole("button", { name: "Apply month" }));
    expect(await screen.findByText("2026-11", { selector: "dd" })).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "2026-13");
    await user.click(screen.getByRole("button", { name: "Apply month" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid UTC month");

    await user.click(screen.getByRole("button", { name: "History back" }));
    await waitFor(() => expect(input).toHaveValue("2026-12"));
    await waitFor(() => expect(months.at(-1)).toBe("2026-12"));
    expect(screen.queryByText(/Enter a valid UTC month/)).not.toBeInTheDocument();
    expect(await screen.findByText("2026-12", { selector: "dd" })).toBeInTheDocument();
  });

  it("uses the platform DORA endpoint for Inari admins", async () => {
    mockServer.use(http.get("*/api/v1/platform/adoption/dora", () => HttpResponse.json(unknownDora("2026-12"))));
    render(<MemoryRouter initialEntries={["/platform/adoption/dora?month=2026-12"]}><PlatformDoraPage /></MemoryRouter>);
    expect(await screen.findByRole("heading", { name: "Instance DORA" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to instance adoption" })).toHaveAttribute("href", "/platform/adoption");
  });
});
