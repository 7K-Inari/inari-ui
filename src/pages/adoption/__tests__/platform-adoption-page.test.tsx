import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { PlatformAdoptionPage } from "@/pages/adoption/platform-adoption-page";
import { instanceAdoption, organizationAdoption } from "@/mocks/fixtures/adoption";
import { mockServer } from "@/mocks/server";

vi.mock("@/tenant/tenant-context", () => ({
  useTenant: () => ({ tenant: "all" }),
}));
vi.mock("@/auth/auth-context", () => ({
  useAuth: () => ({ token: "token" }),
}));
vi.mock("@/auth/permissions-context", () => ({
  usePermissions: () => ({
    canCreateOrganizations: true,
    resolution: "ready",
    retryPermissions: vi.fn(),
  }),
}));

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());

function rows() {
  return [
    organizationAdoption("018f2b6e-42f4-8abc-9def-1234567890ab", "acme", "Acme", 4),
    organizationAdoption("118f2b6e-42f4-8abc-9def-1234567890ab", "globex", "Globex", 5),
  ];
}

function installDefaults() {
  mockServer.use(
    http.get("*/api/v1/platform/adoption", () => HttpResponse.json(instanceAdoption())),
    http.get("*/api/v1/platform/adoption/organizations", () => HttpResponse.json({ items: rows() })),
  );
}

function renderPage() {
  return render(<MemoryRouter initialEntries={["/platform/adoption?window=24h"]}><PlatformAdoptionPage /></MemoryRouter>);
}

describe("PlatformAdoptionPage", () => {
  it("uses independent instance totals and renders per-organization rows", async () => {
    installDefaults();
    renderPage();
    expect(await screen.findByRole("heading", { name: "Instance adoption" })).toBeInTheDocument();
    expect(await screen.findByTestId("metric-active-users")).toHaveTextContent("7");
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Globex")).toBeInTheDocument();
    expect(screen.getByTestId("organization-table")).not.toHaveTextContent("9");
  });

  it("opens accessible per-organization details without calling the organization-only API", async () => {
    installDefaults();
    const user = userEvent.setup();
    renderPage();
    const button = await screen.findByRole("button", { name: "View details for Acme" });
    await user.click(button);
    expect(screen.getByRole("region", { name: "Acme adoption details" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Acme adoption details" })).toHaveTextContent("Small cohort (1–4 users)");
  });

  it("uses keyset Next/Previous and resets cursor history when the window changes", async () => {
    const cursors: Array<string | null> = [];
    const windows: string[] = [];
    mockServer.use(
      http.get("*/api/v1/platform/adoption", ({ request }) => {
        windows.push(new URL(request.url).searchParams.get("window") ?? "");
        return HttpResponse.json(instanceAdoption());
      }),
      http.get("*/api/v1/platform/adoption/organizations", ({ request }) => {
        const url = new URL(request.url);
        cursors.push(url.searchParams.get("cursor"));
        if (url.searchParams.get("cursor") === "page-2") {
          return HttpResponse.json({ items: [rows()[1]] });
        }
        return HttpResponse.json({ items: [rows()[0]], nextCursor: "page-2" });
      }),
    );
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Globex")).toBeInTheDocument();
    expect(screen.getByText("Page 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Rolling UTC window"), "30d");
    await waitFor(() => expect(windows).toContain("30d"));
    expect(screen.queryByText("Page 2")).not.toBeInTheDocument();
    expect(cursors[cursors.length - 1]).toBeNull();
  });

  it("keeps a valid instance summary when the organization table fails", async () => {
    mockServer.use(
      http.get("*/api/v1/platform/adoption", () => HttpResponse.json(instanceAdoption())),
      http.get("*/api/v1/platform/adoption/organizations", () => HttpResponse.json({ detail: "page unavailable" }, { status: 500 })),
    );
    renderPage();
    expect(await screen.findByTestId("metric-active-users")).toHaveTextContent("7");
    expect(screen.getByRole("alert")).toHaveTextContent("page unavailable");
    expect(screen.getByRole("button", { name: "Reset to first page" })).toBeInTheDocument();
  });
});
