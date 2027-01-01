import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { OrganizationDoraPage, PlatformDoraPage } from "@/pages/adoption/dora-page";
import { unknownDora } from "@/mocks/fixtures/adoption";
import { mockServer } from "@/mocks/server";

vi.mock("@/tenant/tenant-context", () => ({ useTenant: () => ({ tenant: "acme" }) }));
vi.mock("@/auth/auth-context", () => ({ useAuth: () => ({ token: "token" }) }));
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => ({
    canCreateOrganizations: true,
    resolution: "ready",
    tenants: { acme: { canViewAdoption: true } },
    retryPermissions: vi.fn(),
  }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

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

  it("uses the platform DORA endpoint for Inari admins", async () => {
    mockServer.use(http.get("*/api/v1/platform/adoption/dora", () => HttpResponse.json(unknownDora("2026-12"))));
    render(<MemoryRouter initialEntries={["/platform/adoption/dora?month=2026-12"]}><PlatformDoraPage /></MemoryRouter>);
    expect(await screen.findByRole("heading", { name: "Instance DORA" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to instance adoption" })).toHaveAttribute("href", "/platform/adoption");
  });
});
