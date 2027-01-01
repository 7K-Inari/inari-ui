import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { AdoptionPage } from "@/pages/adoption/adoption-page";
import { freshAdoption, smallCohortAdoption } from "@/mocks/fixtures/adoption";
import { mockServer } from "@/mocks/server";

let tenant = "acme";
vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant }),
}));
vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "token" }),
}));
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

function renderPage(path = "/acme/adoption?window=24h") {
  return render(<MemoryRouter initialEntries={[path]}><AdoptionPage /></MemoryRouter>);
}

describe("AdoptionPage", () => {
  it("loads fresh organization adoption and links to monthly DORA", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption", () => HttpResponse.json(freshAdoption())));
    renderPage();
    expect(await screen.findByRole("heading", { name: "Organization adoption" })).toBeInTheDocument();
    expect(await screen.findByTestId("metric-active-users")).toHaveTextContent("12");
    expect(screen.getByRole("link", { name: "Monthly DORA" })).toHaveAttribute("href", "/acme/adoption/dora");
  });

  it("shows an accessible loading state without values", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption", async () => new Promise(() => {})));
    renderPage();
    expect(await screen.findByRole("status", { name: "Loading organization adoption…" })).toBeInTheDocument();
    expect(screen.queryByTestId("metric-active-users")).not.toBeInTheDocument();
  });

  it("maps a backend 403 to a forbidden state without exposing metrics", async () => {
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption", () =>
      HttpResponse.json({ detail: "analytics.read denied" }, { status: 403 }),
    ));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Analytics request forbidden");
    expect(screen.getByRole("alert")).toHaveTextContent("analytics.read denied");
    expect(screen.queryByTestId("metric-active-users")).not.toBeInTheDocument();
  });

  it("removes previously loaded metrics and history when a refresh becomes forbidden", async () => {
    let denied = false;
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption", () => denied
      ? HttpResponse.json({ detail: "analytics.read denied" }, { status: 403 })
      : HttpResponse.json(freshAdoption())));
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByTestId("metric-active-users")).toHaveTextContent("12");
    denied = true;
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("analytics.read denied");
    expect(screen.queryByTestId("metric-active-users")).not.toBeInTheDocument();
    expect(screen.queryByText(/Last known good/)).not.toBeInTheDocument();
    expect(screen.queryByText(/provenance/i)).not.toBeInTheDocument();
  });

  it("retains only explicitly labelled last-good content after a hard refresh error", async () => {
    let fail = false;
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption", () => {
      if (fail) return HttpResponse.json({ detail: "aggregate offline" }, { status: 500 });
      return HttpResponse.json(freshAdoption());
    }));
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByTestId("metric-active-users")).toHaveTextContent("12");
    fail = true;
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("aggregate offline");
    expect(screen.getByText(/Last known good/)).toBeInTheDocument();
    expect(screen.getAllByText("Last known value", { selector: ".badge" }).length).toBeGreaterThan(0);
  });

  it("changes the URL and request window without reusing the previous request data", async () => {
    const windows: string[] = [];
    mockServer.use(http.get("*/api/v1/tenants/acme/adoption", ({ request }) => {
      const window = new URL(request.url).searchParams.get("window") ?? "";
      windows.push(window);
      const view = window === "30d" ? smallCohortAdoption(4) : freshAdoption();
      view.meta.window = window;
      return HttpResponse.json(view);
    }));
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByTestId("metric-active-users")).toHaveTextContent("12");
    await user.selectOptions(screen.getByLabelText("Rolling UTC window"), "30d");
    await waitFor(() => expect(windows).toContain("30d"));
    expect(await screen.findByTestId("metric-active-users")).toHaveTextContent("4");
  });
});
